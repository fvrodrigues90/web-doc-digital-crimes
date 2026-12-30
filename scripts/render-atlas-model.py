"""Render a reviewed display model into a transparent map miniature with Blender."""
import sys
from pathlib import Path

import bpy
from mathutils import Vector


def aim(obj, target):
    obj.rotation_euler=(target-obj.location).to_track_quat("-Z","Y").to_euler()


def render(source, output):
    if source.suffix.lower()!=".glb" or output.suffix.lower()!=".png":
        raise ValueError("Use an approved GLB input and a PNG output")
    if output.exists():
        raise FileExistsError("Use a new output for the miniature")
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.gltf(filepath=str(source))
    scene=bpy.context.scene
    mesh=[obj for obj in scene.objects if obj.type=="MESH"]
    corners=[obj.matrix_world@Vector(corner) for obj in mesh for corner in obj.bound_box]
    if not corners:
        raise ValueError("GLB has no visible mesh")
    lower=Vector(tuple(min(v[i] for v in corners) for i in range(3)))
    upper=Vector(tuple(max(v[i] for v in corners) for i in range(3)))
    target=(lower+upper)/2
    size=(upper-lower).length
    if size<=0:
        raise ValueError("GLB has empty bounds")
    bpy.ops.object.camera_add(location=target+size*Vector((1.2,-1.6,1.3)))
    scene.camera=bpy.context.object
    scene.camera.data.type="ORTHO"
    scene.camera.data.ortho_scale=size*1.08
    aim(scene.camera,target)
    for position,power,color in [
        ((-1.2,-.9,2),95,(1,.91,.78)),
        ((1.5,1.3,1.4),60,(.65,.81,1)),
        ((.8,-1.4,.6),36,(1,.96,.86)),
    ]:
        bpy.ops.object.light_add(type="AREA",location=target+size*Vector(position))
        light=bpy.context.object
        light.data.energy=power*size**2
        light.data.shape="DISK"
        light.data.size=size
        light.data.color=color
        aim(light,target)
    scene.render.engine="CYCLES"
    scene.cycles.device="CPU"
    scene.cycles.samples=16
    scene.cycles.use_denoising=True
    scene.render.film_transparent=True
    scene.render.resolution_x=scene.render.resolution_y=512
    scene.render.resolution_percentage=100
    scene.render.image_settings.file_format="PNG"
    scene.render.image_settings.color_mode="RGBA"
    scene.render.threads_mode="FIXED"
    scene.render.threads=4
    output.parent.mkdir(parents=True,exist_ok=True)
    scene.render.filepath=str(output)
    bpy.ops.render.render(write_still=True)


if __name__=="__main__":
    source,output=sys.argv[sys.argv.index("--")+1:]
    render(Path(source).resolve(),Path(output).resolve())
