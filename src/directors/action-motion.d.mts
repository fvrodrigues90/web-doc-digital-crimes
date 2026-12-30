import type {Scene} from '../types';
type Instances=NonNullable<Scene['modelInstances']>;
export function sampleInstances(instances:Instances,frame:number):Instances;
export function motionErrors(scene:Scene,fps:number):string[];
import type {Vector3} from '../types';
type Pose={position:Vector3;target:Vector3};
export function followPose(scene:Scene,instances:Instances,pose:Pose):Pose;
