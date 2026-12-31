package com.vitrina.settings;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface SettingsRepository extends JpaRepository<Settings, Long> {

    // The settings table is a singleton (id = 1).
    @Query("select s from Settings s where s.id = 1")
    Settings findSingleton(@Param("id") Long id);

    boolean existsById(Long id);
}
