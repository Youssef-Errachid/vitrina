package com.vitrina.product.entity;

import jakarta.persistence.*;

// One row of product_faq_translation (the lang column is the map key in ProductFaq).
@Embeddable
public class FaqTranslation {

    @Column(name = "question", nullable = false, length = 500)
    private String question;

    @Column(name = "answer", nullable = false, columnDefinition = "TEXT")
    private String answer;

    protected FaqTranslation() {
    }

    public FaqTranslation(String question, String answer) {
        this.question = question;
        this.answer = answer;
    }

    public String getQuestion() { return question; }
    public String getAnswer() { return answer; }
}
