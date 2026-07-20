import { Injectable } from '@nestjs/common';

export type HealthStatus = {
  status: string
};

@Injectable()
export class AppService {
  getHealth(): HealthStatus {
    return { "status": "OK" };
  }
}
