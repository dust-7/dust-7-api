import { Controller, Get, Param, HttpException, HttpStatus } from '@nestjs/common';
import { Throttle } from '@nestjs/throttler';
import { CheckpointService } from './checkpoint.service';

@Controller('checkpoint')
export class CheckpointController {
  constructor(private readonly checkpointService: CheckpointService) {}

  @Throttle({
    seconds: { limit: 3 },
    minute: { limit: 10 },
    hour: { limit: 25 },
    day: { limit: 40 },
  })
  @Get(':location')
  get(@Param('location') location: string) {
    location = location.toLowerCase();

    if (!['woodlands', 'tuas'].includes(location)) throw new HttpException('Invalid location', HttpStatus.BAD_REQUEST);

    return this.checkpointService.get(location as 'woodlands' | 'tuas');
  }
}
