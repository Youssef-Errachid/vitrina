package com.vitrina.category.mapper;

import com.vitrina.category.dto.CategoryResponse;
import com.vitrina.category.entity.Category;
import org.mapstruct.Mapper;

@Mapper(componentModel = "spring")
public interface CategoryMapper {
    CategoryResponse toResponse(Category category);
}