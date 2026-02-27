#version 410 core

in vec3 fNormal;
in vec4 fPosEye;
in vec2 fTexCoords;
in vec3 fragPos;
in vec4 fragPosLightSpace;

out vec4 fColor;

uniform vec3 lightDir;
uniform vec3 lightColor;

uniform vec3 pointLightPos1;
uniform vec3 pointLightPos2;
uniform vec3 pointLightPos3;
uniform vec3 pointLightColor1;
uniform vec3 pointLightColor2;
uniform vec3 pointLightColor3;
uniform float attConstant;
uniform float attLinear;
uniform float attQuadratic;

uniform vec3 spotDir;
uniform float cutOff;
uniform float outerCutOff;

uniform sampler2D diffuseTexture;
uniform sampler2D specularTexture;

uniform sampler2D shadowMap;

uniform bool fogEnabled;
uniform vec4 fogColor;
uniform float fogDensity;

vec3 ambient;
float ambientStrength = 0.2f;
vec3 diffuse;
vec3 specular;
float specularStrength = 0.5f;
float shininess = 32.0f;

float computeFog() {
    if (!fogEnabled) {
        return 1.0f;
    }
    float fragmentDistance = length(fPosEye.xyz);
    float fogFactor = exp(-pow(fragmentDistance * fogDensity, 2));
    return clamp(fogFactor, 0.0f, 1.0f);
}

void computeDirectionalLight()
{        
    vec3 cameraPosEye = vec3(0.0f);
    vec3 normalEye = normalize(fNormal);
    vec3 lightDirN = normalize(lightDir);
    vec3 viewDirN = normalize(cameraPosEye - fPosEye.xyz);
    
    ambient = ambientStrength * lightColor;
    diffuse = max(dot(normalEye, lightDirN), 0.0f) * lightColor;
    
    vec3 reflection = reflect(-lightDirN, normalEye);
    float specCoeff = pow(max(dot(viewDirN, reflection), 0.0f), shininess);
    specular = specularStrength * specCoeff * lightColor;
}

vec3 computePointLight(vec3 pointLightPos, vec3 pointLightColor)
{
    vec3 cameraPosEye = vec3(0.0f);
    vec3 normalEye = normalize(fNormal);
    vec3 viewDirN = normalize(cameraPosEye - fPosEye.xyz);
    
    vec3 lightDirN = normalize(pointLightPos - fragPos);
    float distance = length(pointLightPos - fragPos);
    
    float attenuation = 1.0f / (attConstant + attLinear * distance + attQuadratic * distance * distance);
    
    float intensityMultiplier = 5.0f;
    
    float diff = max(dot(normalEye, lightDirN), 0.0f);
    vec3 pointDiffuse = diff * pointLightColor * attenuation * intensityMultiplier;
    
    vec3 reflection = reflect(-lightDirN, normalEye);
    float specCoeff = pow(max(dot(viewDirN, reflection), 0.0f), shininess);
    vec3 pointSpecular = specularStrength * specCoeff * pointLightColor * attenuation * intensityMultiplier;
    
    vec3 pointAmbient = 0.6f * pointLightColor * attenuation;
    
    return pointAmbient + pointDiffuse + pointSpecular;
}

float computeShadow() {
    vec3 normalizedCoords = fragPosLightSpace.xyz / fragPosLightSpace.w;
    normalizedCoords = normalizedCoords * 0.5 + 0.5;

    if (normalizedCoords.z > 1.0f)
        return 0.0f;

    float closestDepth = texture(shadowMap, normalizedCoords.xy).r;
    float currentDepth = normalizedCoords.z;

    float bias = 0.005f;
    float shadow = currentDepth - bias > closestDepth ? 1.0f : 0.0f;

    return shadow;
}

void main() 
{
    computeDirectionalLight();
    
    vec3 baseColor = texture(diffuseTexture, fTexCoords).rgb;
    
    ambient *= baseColor;
    diffuse *= baseColor;
    specular *= texture(specularTexture, fTexCoords).rgb;
    

    float shadow = computeShadow();
    
    
    vec3 directionalLight = ambient + (1.0f - shadow) * (diffuse + specular);
    
   
    vec3 pointLight = vec3(0.0);
    
    pointLight += computePointLight(pointLightPos1, pointLightColor1);
    pointLight += computePointLight(pointLightPos2, pointLightColor2);
    pointLight += computePointLight(pointLightPos3, pointLightColor3);
    
    
    vec3 totalLight = directionalLight + pointLight;
    
    
    totalLight = min(totalLight, vec3(3.0f));
    
    
    float fogFactor = computeFog();
    vec4 colorWithoutFog = vec4(totalLight, 1.0f);
    fColor = mix(fogColor, colorWithoutFog, fogFactor);
}