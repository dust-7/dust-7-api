import { Test, TestingModule } from '@nestjs/testing';
import { FetchService } from './fetch.service';

describe('FetchService', () => {
  let service: FetchService;
  let spy: jest.SpyInstance | undefined;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [FetchService],
    }).compile();

    service = module.get<FetchService>(FetchService);
  });

  afterEach(() => {
    if (spy) spy.mockRestore();
  });

  describe('arrayBuffer', () => {
    it('should parse responses as arrayBuffer', async () => {
      const expectedResponse = new Uint8Array([1, 2, 3]).buffer;

      spy = jest.spyOn(global, 'fetch').mockResolvedValue(new Response(expectedResponse));
      const response = await service.arrayBuffer('https://www.example.com/');

      expect(new Uint8Array(response)).toStrictEqual(new Uint8Array(expectedResponse));
    });
  });

  describe('json', () => {
    it('should parse responses as json', async () => {
      const expectedResponse = { foo: 'bar' };

      spy = jest.spyOn(global, 'fetch').mockResolvedValue(new Response(JSON.stringify(expectedResponse)));

      await expect(service.json('https://www.example.com/')).resolves.toEqual(expectedResponse);
    });
  });

  describe('text', () => {
    it('should parse responses as text', async () => {
      const expectedResponse = 'foo';

      spy = jest.spyOn(global, 'fetch').mockResolvedValue(new Response(expectedResponse));

      await expect(service.text('https://www.example.com/')).resolves.toBe(expectedResponse);
    });
  });
});
