package com.vitrina.category.mapper;

import com.vitrina.category.dto.CategoryOptionResponse;
import com.vitrina.category.dto.CategoryResponse;
import com.vitrina.category.entity.Category;
import org.mapstruct.Mapper;
import org.mapstruct.Mapping;

@Mapper(componentModel = "spring")
public interface CategoryMapper {
    @Mapping(target = "productCount", ignore = true)
    CategoryResponse toResponse(Category category);

    CategoryOptionResponse toOption(Category category);
}
