package com.vitrina.template.mapper;

import com.vitrina.template.dto.TemplateResponse;
import com.vitrina.template.entity.Template;
import org.mapstruct.Mapper;

@Mapper(componentModel = "spring")
public interface TemplateMapper {
    TemplateResponse toResponse(Template template);
}
