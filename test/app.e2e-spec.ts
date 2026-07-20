import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { App } from 'supertest/types';
import { AppModule } from './../src/app.module';

describe('AppController (e2e)', () => {
  let app: INestApplication<App>;

  beforeEach(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleFixture.createNestApplication();
    await app.init();
  });

  it('/ (GET)', () => {
    return request(app.getHttpServer())
      .get('/')
      .expect(404);
  });

  it('should be rate limited', () => {
    return request(app.getHttpServer())
      .get('/health')
      .expect('X-RateLimit-Limit-day', '100');
  });

  it('/health (GET)', () => {
    const expectedBody = { status: 'OK' };

    return request(app.getHttpServer())
      .get('/health')
      .expect(200, expectedBody);
  });

  afterEach(async () => {
    await app.close();
  });
});
