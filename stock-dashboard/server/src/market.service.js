import nestCommon from '@nestjs/common';
import { marketDashboard } from './market-data.js';

const { Injectable } = nestCommon;

class MarketService {
  getDashboard() {
    return marketDashboard;
  }
}

Injectable()(MarketService);

export { MarketService };
