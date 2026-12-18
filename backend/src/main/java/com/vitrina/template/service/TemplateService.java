package com.vitrina.template.service;

import com.vitrina.template.dto.TemplateResponse;
import com.vitrina.template.mapper.TemplateMapper;
import com.vitrina.template.repository.TemplateRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
public class TemplateService {

    private final TemplateRepository templates;
    private final TemplateMapper mapper;

    public TemplateService(TemplateRepository templates, TemplateMapper mapper) {
        this.templates = templates;
        this.mapper = mapper;
    }

    @Transactional(readOnly = true)
    public List<TemplateResponse> findAll() {
        return templates.findAllByOrderByIdAsc().stream().map(mapper::toResponse).toList();
    }
}
