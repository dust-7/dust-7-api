import { Test, TestingModule } from '@nestjs/testing';
import { ConfigModule } from '@nestjs/config';
import { CheckpointService, CheckpointImages } from './checkpoint.service';
import { FetchModule } from '../fetch/fetch.module';
import { Cache, CACHE_MANAGER } from '@nestjs/cache-manager';

describe('CheckpointService', () => {
  let service: CheckpointService;
  let cacheManager: Cache;
  const spies: jest.SpyInstance[] = [];

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      imports: [
        ConfigModule.forRoot(),
        FetchModule,
      ],
      providers: [
        CheckpointService,
        {
          provide: CACHE_MANAGER,
          useValue: {
            get: jest.fn(),
            set: jest.fn(),
            del: jest.fn(),
          },
        },
      ],
    }).compile();

    service = module.get<CheckpointService>(CheckpointService);
    cacheManager = module.get<Cache>(CACHE_MANAGER);
  });

  afterEach(() => {
    spies.forEach(spy => spy.mockRestore());
    spies.length = 0;
  });

  describe('get', () => {
    it('should populate cache and return an array of images when images are not in cache', async () => {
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

      const expectedResponse: CheckpointImages = {
        '1': exampleBase64image,
        '2': exampleBase64image,
        '3': exampleBase64image,
      };

      await expect(service.get('woodlands')).resolves.toEqual(expectedResponse);
    });
  });

  describe('get', () => {
    it('should return from cache when images are in cache', async () => {
      // cache hit on `checkpoint_${location}`
      const exampleArrayBuffer = new Uint8Array([1, 2, 3]).buffer;
      const exampleBase64image = Buffer.from(exampleArrayBuffer).toString('base64');
      const expectedResponse: CheckpointImages = {
        '1': exampleBase64image,
        '2': exampleBase64image,
      };

      const cacheSpy = jest.spyOn(cacheManager, 'get').mockImplementation(async (key) => {
        if (key === 'checkpoint_woodlands') return expectedResponse;
      });
      const fetchSpy = jest.spyOn(global, 'fetch');

      spies.push(cacheSpy, fetchSpy);

      await expect(service.get('woodlands')).resolves.toEqual(expectedResponse);
      expect(cacheSpy).toHaveBeenCalledTimes(1);
      expect(fetchSpy).toHaveBeenCalledTimes(0);
    });
  });

  describe('get', () => {
    it('should wait and return from cache when \'checkpoint_is-caching\' is true', async () => {
      const cacheSpy = jest.spyOn(cacheManager, 'get').mockImplementation(async (key) => {
        if (key === 'checkpoint_is-caching') return true;
      });

      const exampleArrayBuffer = new Uint8Array([1, 2, 3]).buffer;
      const exampleBase64image = Buffer.from(exampleArrayBuffer).toString('base64');
      const expectedResponse: CheckpointImages = {
        '1': exampleBase64image,
        '2': exampleBase64image,
      };

      // wait 0.4 sec, then mock cache for 'checkpoint_woodlands'
      setTimeout(() => {
        cacheSpy.mockImplementation(async (key) => {
          if (key === 'checkpoint_woodlands') return expectedResponse;
        });
      }, 400);

      const fetchSpy = jest.spyOn(global, 'fetch');

      spies.push(cacheSpy, fetchSpy);

      await expect(service.get('woodlands')).resolves.toEqual(expectedResponse);
      expect(cacheSpy).toHaveBeenCalledTimes(4);
      expect(fetchSpy).toHaveBeenCalledTimes(0);
    });
  });
});
