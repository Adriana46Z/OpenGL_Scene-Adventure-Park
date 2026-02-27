#version 330 core

layout(location = 0) in vec3 inPosition;
layout(location = 1) in vec3 inNormal;
layout(location = 2) in vec2 inTexCoords;

out vec2 TexCoords;

uniform mat4 model;
uniform mat4 view;
uniform mat4 projection;

void main()
{
 
    vec4 pos = projection * mat4(mat3(view)) * model * vec4(inPosition, 1.0);
    
    gl_Position = vec4(pos.xy, pos.w, pos.w);
    
    TexCoords = inTexCoords;
}