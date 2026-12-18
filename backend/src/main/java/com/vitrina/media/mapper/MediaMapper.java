package com.vitrina.media.mapper;

import com.vitrina.media.dto.MediaResponse;
import com.vitrina.media.entity.Media;
import org.mapstruct.Mapper;

@Mapper(componentModel = "spring")
public interface MediaMapper {
    MediaResponse toResponse(Media media);
}
