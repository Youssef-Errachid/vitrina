package com.vitrina.template.controller;

import com.vitrina.template.dto.TemplateResponse;
import com.vitrina.template.service.TemplateService;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
public class TemplateController {

    private final TemplateService service;

    public TemplateController(TemplateService service) {
        this.service = service;
    }

    // Used by the admin product form to pick a template.
    @GetMapping("/api/admin/templates")
    public List<TemplateResponse> list() {
        return service.findAll();
    }
}
