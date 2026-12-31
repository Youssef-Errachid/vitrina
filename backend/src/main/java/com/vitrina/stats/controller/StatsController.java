package com.vitrina.stats.controller;

import com.vitrina.stats.dto.StatsResponse;
import com.vitrina.stats.service.StatsService;
import jakarta.servlet.http.HttpServletRequest;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDate;

@RestController
public class StatsController {

    private final StatsService service;

    public StatsController(StatsService service) {
        this.service = service;
    }

    // Called once per browser session by the product page.
    @PostMapping("/api/public/products/{id}/visits")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void visit(@PathVariable Long id, HttpServletRequest http) {
        service.recordVisit(id, http.getRemoteAddr());
    }

    // ?from=2026-12-01&to=2026-12-31 (dates included); default: the last 30 days.
    @GetMapping("/api/admin/stats")
    public StatsResponse stats(
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate from,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate to,
            @RequestParam(defaultValue = "fr") String lang,
            @RequestParam(defaultValue = "visits") String sort,
            @RequestParam(defaultValue = "desc") String dir,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size) {
        LocalDate end = to != null ? to : service.today();
        LocalDate start = from != null ? from : end.minusDays(29);
        return service.stats(start, end, lang, sort, dir, page, size);
    }
}
