#version 330
in vec3 position;
uniform mat4 vp;
out vec2 world;
void main(){
    world=position.xy;
    gl_Position=vp*vec4(position,1.);
}
