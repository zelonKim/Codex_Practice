import nestCommon from '@nestjs/common';
import { MarketService } from './market.service.js';

const { Controller, Get, Inject } = nestCommon;

class MarketController {
  constructor(marketService) {
    this.marketService = marketService;
  }

  getDashboard() {
    return this.marketService.getDashboard();
  }
}

Controller('market')(MarketController);
Inject(MarketService)(MarketController, undefined, 0);
Get('dashboard')(
  MarketController.prototype,
  'getDashboard',
  Object.getOwnPropertyDescriptor(MarketController.prototype, 'getDashboard'),
);

export { MarketController };
