import { Body, Controller, Get, Param, Post } from '@nestjs/common';
import { TransportationService } from './transportation.service';

@Controller('api/v1/transportation')
export class TransportationController {
  constructor(private readonly transportationService: TransportationService) {}

  @Get('trips')
  async findAllTrips() {
    return this.transportationService.findAllTrips();
  }

  @Post('trips')
  async createTrip(@Body() body: any) {
    return this.transportationService.createTrip(body);
  }

  @Post('stops/:stopId/pod')
  async submitPod(@Param('stopId') stopId: string, @Body() body: any) {
    return this.transportationService.submitPod(stopId, body);
  }
}

