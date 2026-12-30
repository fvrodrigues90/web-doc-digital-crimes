"""Audio-derived word timestamps, matched to the supplied text. Never evenly time text."""
import argparse,difflib,hashlib,json,re,unicodedata,subprocess,time
from pathlib import Path

def normalize(text):
 return ''.join(c for c in unicodedata.normalize('NFKD',text).casefold() if c.isalnum())

def tokens(text):
 rows=[]
 for m in re.finditer(r"\S+",text):
  if normalize(m.group()):rows.append({'index':len(rows),'text':m.group(),'normalized':normalize(m.group()),'charStart':m.start(),'charEnd':m.end()})
 return rows

def match_words(text,raw,aliases=None):
 from num2words import num2words
 language=(raw.get('language') or 'en').split('-')[0]
 number_keys={}
 for n in range(0,101):
  try:number_keys[normalize(num2words(n,lang=language))]=str(n)
  except NotImplementedError:break
 key=lambda value:number_keys.get(normalize(value),normalize(value))
 aliases=aliases or {};normalizations=[]
 expected=tokens(text);measured=[dict(w) for s in raw['segments'] for w in s['words'] if normalize(w['word'])]
 a=[key(w['text']) for w in expected];b=[key(w['word']) for w in measured]
 for i,value in enumerate(a):
  if value in aliases:
   allowed=aliases[value]
   for j,recognized in enumerate(b):
    if recognized in allowed and difflib.SequenceMatcher(None,value,recognized).ratio()>=.72:b[j]=value;normalizations.append({'type':'reviewed-lexical-alias','expected':value,'recognized':recognized,'asrIndex':j})
 for word in expected:word.update(status='unmatched',start=None,end=None,probability=0,asrIndices=[])
 extra=[]
 for tag,i,j,k,l in difflib.SequenceMatcher(None,a,b,autojunk=False).get_opcodes():
  if tag=='equal':
   for ei,mi in zip(range(i,j),range(k,l)):
    w=measured[mi];expected[ei].update(status='matched',start=w['start'],end=w['end'],probability=w.get('probability',0),asrIndices=[mi])
    if normalize(expected[ei]['text'])!=normalize(w['word']):normalizations.append({'type':'numeric-or-lexical-normalization','wordIndex':ei,'expected':expected[ei]['text'],'recognized':w['word']})
  elif tag=='replace' and ''.join(a[i:j])==''.join(b[k:l]):
   # Segmentation differences (e.g. sea floor/seafloor): retain measured group bounds.
   for ei in range(i,j):expected[ei].update(status='measured-group',start=measured[k]['start'],end=measured[l-1]['end'],probability=min(w.get('probability',0) for w in measured[k:l]),asrIndices=list(range(k,l)),group=f'{k}:{l}')
  elif tag=='replace' and j-i==l-k:
   for ei,mi in zip(range(i,j),range(k,l)):
    w=measured[mi];ratio=difflib.SequenceMatcher(None,a[ei],b[mi]).ratio()
    if ratio>=.72:expected[ei].update(status='approximate',start=w['start'],end=w['end'],probability=w.get('probability',0),asrIndices=[mi],recognized=w['word'])
   extra.append({'type':'text-mismatch','expected':text[expected[i]['charStart']:expected[j-1]['charEnd']],'recognized':' '.join(w['word'].strip() for w in measured[k:l]),'expectedWordRange':[i,j],'audioRange':[measured[k]['start'],measured[l-1]['end']]})
  else:
   extra.append({'type':'text-mismatch','expected':' '.join(w['text'] for w in expected[i:j]),'recognized':' '.join(w['word'].strip() for w in measured[k:l]),'expectedWordRange':[i,j],'audioRange':[measured[k]['start'],measured[l-1]['end']] if l>k else None})
 sentences=[]
 for m in re.finditer(r'[^\n]+',text):
  indexes=[w['index'] for w in expected if m.start()<=w['charStart']<m.end()]
  if not indexes:continue
  words=[expected[x] for x in indexes];timed=[w for w in words if w['start'] is not None]
  sentences.append({'id':f'utterance-{len(sentences)+1:03d}','text':m.group().strip(),'wordStart':indexes[0],'wordEnd':indexes[-1]+1,'start':min((w['start'] for w in timed),default=None),'end':max((w['end'] for w in timed),default=None),'complete':len(timed)==len(words)})
 coverage=sum(w['status'] in ['matched','measured-group'] for w in expected)/max(1,len(expected))
 issues=extra+[{'type':'unmatched-word','wordIndex':w['index'],'text':w['text']} for w in expected if w['status']=='unmatched']
 return {'words':expected,'utterances':sentences,'recognizedWords':measured,'quality':{'exactCoverage':coverage,'unmatchedWords':sum(w['status']=='unmatched' for w in expected),'approximateWords':sum(w['status']=='approximate' for w in expected),'issues':issues,'requiresReview':bool(issues),'normalizations':normalizations}}

def refine_with_audio(audio_file,result):
 import numpy as np
 pcm=subprocess.check_output(['ffmpeg','-v','error','-i',audio_file,'-ac','1','-ar','16000','-f','f32le','-'])
 values=np.frombuffer(pcm,dtype='<f4');hop=160
 if len(values)<hop:return
 windows=values[:len(values)//hop*hop].reshape(-1,hop);rms=np.sqrt(np.mean(windows*windows,axis=1));db=20*np.log10(np.maximum(rms,1e-10));threshold=max(-55,float(np.max(db))-40)
 refinements=[];warnings=[]
 for word in result['words']:
  if word['start'] is None:continue
  start,end=word['start'],word['end'];i=max(0,int(start*100));j=min(len(db),int(end*100)+1)
  active=np.flatnonzero(db[i:j]>threshold)
  if len(active):
   measured_start=max(start,(i+int(active[0]))/100-.025);measured_end=min(end,(i+int(active[-1])+1)/100+.025)
   if measured_start-start>.12 or end-measured_end>.12:
    word['rawStart']=start;word['rawEnd']=end;word['start']=measured_start if measured_start-start>.12 else start;word['end']=measured_end if end-measured_end>.12 else end
    refinements.append({'wordIndex':word['index'],'original':[start,end],'refined':[word['start'],word['end']],'method':'measured-energy-edges-inside-asr-interval'})
  elif end-start>.12:warnings.append({'id':f"silence-{word['index']}",'type':'word-without-detected-energy','wordIndex':word['index'],'interval':[start,end]})
  if word['probability']<.25:warnings.append({'id':f"confidence-{word['index']}",'type':'low-asr-confidence','wordIndex':word['index'],'probability':word['probability'],'text':word['text']})
 for utterance in result['utterances']:
  words=result['words'][utterance['wordStart']:utterance['wordEnd']];timed=[w for w in words if w['start'] is not None]
  utterance['start']=min((w['start'] for w in timed),default=None);utterance['end']=max((w['end'] for w in timed),default=None)
 result['audioAnalysis']={'method':'PCM16kHz-10ms-RMS','thresholdDbFS':threshold,'refinements':refinements,'warnings':warnings}
 result['quality']['warnings']=warnings

def main():
 p=argparse.ArgumentParser();p.add_argument('--audio',required=True);p.add_argument('--text');p.add_argument('--output',required=True);p.add_argument('--model',default='small');p.add_argument('--language',default='auto');p.add_argument('--raw-asr');p.add_argument('--lexicon');p.add_argument('--model-dir',default='.cache/narration-runtime/models')
 p.add_argument('--transcript-only',action='store_true',help='Save recognized text and word timestamps without a reference transcript.')
 args=p.parse_args()
 if not args.text and not args.transcript_only:
  p.error('--text is required for alignment; use --transcript-only for transcription.')
 began=time.monotonic()
 audio_sha=hashlib.sha256(Path(args.audio).read_bytes()).hexdigest()
 if args.raw_asr:
  raw=json.loads(Path(args.raw_asr).read_text(encoding='utf-8'))
  if raw.get('audioSha256')!=audio_sha:raise ValueError('Raw ASR was not bound to this audio file')
 else:
  from faster_whisper import WhisperModel
  model=WhisperModel(args.model,device='cpu',compute_type='int8',cpu_threads=2,num_workers=1,download_root=args.model_dir)
  segs,info=model.transcribe(args.audio,language=None if args.language=='auto' else args.language,word_timestamps=True,vad_filter=True,beam_size=5)
  rows=[]
  for s in segs:
   rows.append({'id':s.id,'start':s.start,'end':s.end,'text':s.text,'words':[{'word':w.word,'start':w.start,'end':w.end,'probability':w.probability} for w in s.words]})
   print(f'{s.start:.2f}–{s.end:.2f}',flush=True)
  raw={'engine':'faster-whisper','model':args.model,'language':info.language,'segments':rows}
 duration=float(subprocess.check_output(['ffprobe','-v','error','-show_entries','format=duration','-of','default=nw=1:nk=1',args.audio]))
 out=Path(args.output)
 out.parent.mkdir(parents=True,exist_ok=True)
 if args.transcript_only:
  transcript={**raw,'schemaVersion':1,'audioSha256':audio_sha,'durationSec':duration,
              'text':' '.join(s['text'].strip() for s in raw['segments'])}
  out.write_text(json.dumps(transcript,ensure_ascii=False,indent=2)+'\n',encoding='utf-8')
  print(f'Transcription saved: {len(raw["segments"])} segments',flush=True)
  return
 text=Path(args.text).read_text(encoding='utf-8-sig')
 result={'schemaVersion':1,'method':'asr-word-timestamps+canonical-text-sequence-alignment','engine':raw.get('engine','faster-whisper'),'model':raw.get('model',args.model),'language':raw.get('language'),'audioSha256':audio_sha,'textSha256':hashlib.sha256(Path(args.text).read_bytes()).hexdigest(),'durationSec':duration,'elapsedSec':time.monotonic()-began,**match_words(text,raw,json.loads(Path(args.lexicon).read_text(encoding='utf-8')).get('aliases') if args.lexicon else None)}
 refine_with_audio(args.audio,result)
 out.write_text(json.dumps(result,ensure_ascii=False,indent=2)+'\n',encoding='utf-8');print(json.dumps(result['quality'],ensure_ascii=False),flush=True)
if __name__=='__main__':main()
