import nestCommon from '@nestjs/common';
import { MarketController } from './market.controller.js';
import { MarketService } from './market.service.js';

const { Module } = nestCommon;

class AppModule {}

Module({ controllers: [MarketController], providers: [MarketService] })(AppModule);

export { AppModule };
