import {
  Controller,
  Get,
  Post,
  Delete,
  Body,
  Param,
  HttpCode,
  HttpStatus,
} from '@nestjs/common';
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiParam,
} from '@nestjs/swagger';
import { PromocodesService } from './promocodes.service';
import { CreatePromocodeDto } from './dto/create-promocode.dto';
import { ActivatePromocodeDto } from './dto/activate-promocode.dto';

@ApiTags('Promocodes')
@Controller('promocodes')
export class PromocodesController {
  constructor(private readonly promocodesService: PromocodesService) {}

  @Post()
  @ApiOperation({ summary: 'Создать промокод' })
  @ApiResponse({ status: 201, description: 'Промокод создан' })
  @ApiResponse({ status: 400, description: 'Невалидные данные' })
  @ApiResponse({ status: 409, description: 'Промокод с таким кодом уже существует' })
  create(@Body() dto: CreatePromocodeDto) {
    return this.promocodesService.create(dto);
  }

  @Get()
  @ApiOperation({ summary: 'Получить список всех промокодов' })
  @ApiResponse({ status: 200, description: 'Список промокодов' })
  findAll() {
    return this.promocodesService.findAll();
  }

  @Get(':id')
  @ApiOperation({ summary: 'Получить промокод по ID' })
  @ApiParam({ name: 'id', description: 'UUID промокода' })
  @ApiResponse({ status: 200, description: 'Данные промокода с историей активаций' })
  @ApiResponse({ status: 404, description: 'Промокод не найден' })
  findOne(@Param('id') id: string) {
    return this.promocodesService.findOne(id);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Удалить промокод' })
  @ApiParam({ name: 'id', description: 'UUID промокода' })
  @ApiResponse({ status: 200, description: 'Промокод удалён' })
  @ApiResponse({ status: 404, description: 'Промокод не найден' })
  remove(@Param('id') id: string) {
    return this.promocodesService.remove(id);
  }

  @Post(':code/activate')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Активировать промокод по email' })
  @ApiParam({ name: 'code', description: 'Код промокода (например, SUMMER25)' })
  @ApiResponse({ status: 200, description: 'Промокод активирован' })
  @ApiResponse({ status: 404, description: 'Промокод не найден' })
  @ApiResponse({ status: 409, description: 'Email уже активировал этот промокод' })
  @ApiResponse({ status: 422, description: 'Промокод истёк или превышен лимит' })
  activate(@Param('code') code: string, @Body() dto: ActivatePromocodeDto) {
    return this.promocodesService.activate(code, dto);
  }
}
