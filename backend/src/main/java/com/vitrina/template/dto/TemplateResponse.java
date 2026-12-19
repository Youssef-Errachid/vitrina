package com.vitrina.template.dto;

// code identifies the React template in frontend/src/store/templates/registry.js
public record TemplateResponse(Long id, String code, String name, String description, String previewUrl) {
}

