import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { App } from 'supertest/types';
import { AppModule } from './../src/app.module';
import { CACHE_MANAGER } from '@nestjs/cache-manager';

describe('AppController (e2e)', () => {
  let app: INestApplication<App>;
  const spies: jest.SpyInstance[] = [];

  beforeEach(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).overrideProvider(CACHE_MANAGER)
      .useValue({
        get: jest.fn(),
        set: jest.fn(),
        del: jest.fn(),
      })
      .compile();

    app = moduleFixture.createNestApplication();
    await app.init();
  });

  afterEach(async () => {
    spies.forEach(spy => spy.mockRestore());
    spies.length = 0;

    await app.close();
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

  it('/checkpoint/woodlands (GET)', () => {
    const exampleArrayBuffer = new Uint8Array([1, 2, 3]).buffer;
    const exampleBase64image = Buffer.from(exampleArrayBuffer).toString('base64');

    spies.push(jest.spyOn(global, 'fetch').mockImplementation(async (url: string | URL | Request) => {
      if (typeof url === 'string' && url.includes('/Traffic-Images')) {
        return new Response(JSON.stringify({
          "odata.metadata": "",
          "value": [
            {
              "CameraID": "2701",
              "Latitude": 1.0,
              "Longitude": 100.0,
              "ImageLink": "https://www.example.com/image1.jpg"
            },
            {
              "CameraID": "2702",
              "Latitude": 1.0,
              "Longitude": 100.0,
              "ImageLink": "https://www.example.com/image2.jpg"
            },
            {
              "CameraID": "2704",
              "Latitude": 1.0,
              "Longitude": 100.0,
              "ImageLink": "https://www.example.com/image3.jpg"
            },
            {
              "CameraID": "4703",
              "Latitude": 1.0,
              "Longitude": 100.0,
              "ImageLink": "https://www.example.com/image4.jpg"
            },
            {
              "CameraID": "4712",
              "Latitude": 1.0,
              "Longitude": 100.0,
              "ImageLink": "https://www.example.com/image5.jpg"
            },
            {
              "CameraID": "4713",
              "Latitude": 1.0,
              "Longitude": 100.0,
              "ImageLink": "https://www.example.com/image6.jpg"
            },
          ]
        }));
      }

      if (typeof url === 'string' && url.includes('.jpg')) {
        return new Response(exampleArrayBuffer);
      }

      throw new Error(`Unexpected fetch for ${url}`);
    }));

    const expectedBody = {
      '1': exampleBase64image,
      '2': exampleBase64image,
      '3': exampleBase64image,
    };

    return request(app.getHttpServer())
      .get('/checkpoint/woodlands')
      .expect(200, expectedBody);
  });
});
