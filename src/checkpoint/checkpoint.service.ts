import { Inject, Injectable, Logger, InternalServerErrorException } from '@nestjs/common';
import { Cache, CACHE_MANAGER } from '@nestjs/cache-manager';
import { ConfigService } from '@nestjs/config';
import { FetchService } from '../fetch/fetch.service';

export interface TrafficImagesData {
  "odata.metadata": string,
  value: {
    CameraID: string;
    Latitude: number;
    Longitude: number;
    ImageLink: string;
  }[];
}

export interface CheckpointImages {
  [key: string]: string;
};

@Injectable()
export class CheckpointService {
  constructor(
    @Inject(CACHE_MANAGER) private cacheManager: Cache,
    private configService: ConfigService,
    private fetchService: FetchService,
  ) { }

  private readonly logger = new Logger(CheckpointService.name);

  async get(location: 'woodlands' | 'tuas'): Promise<CheckpointImages> {
    try {
      let cachedImages = await this.cacheManager.get<CheckpointImages>(`checkpoint_${location}`);

      if (cachedImages) return cachedImages;

      let isCaching = await this.cacheManager.get<boolean>('checkpoint_is-caching');

      if (isCaching) {
        // caching was triggered by another process, so wait for result

        let attempts = 1;

        do {
          await new Promise((resolve) => setTimeout(resolve, 500)); // wait 0.5 sec

          attempts++;
          isCaching = await this.cacheManager.get<boolean>('checkpoint_is-caching');
        } while (isCaching && attempts < 5); // wait max 2 sec

        cachedImages = await this.cacheManager.get<CheckpointImages>(`checkpoint_${location}`);

        if (cachedImages) return cachedImages;
        else {
          throw new Error(`Unexpected cache miss for checkpoint_${location}. isCaching: ${isCaching}, attempts: ${attempts}`);
        }
      } else {
        // trigger caching

        const cache = await this.cacheCheckpointImages();

        return cache[location];
      }
    } catch (error) {
      if (error instanceof Error) this.logger.error(error.message, error.stack);
      else this.logger.error(error);

      throw new InternalServerErrorException();
    }
  }

  private async cacheCheckpointImages() {
    await this.cacheManager.set<boolean>('checkpoint_is-caching', true, 1000 * 2);

    const imagesMap = {
      '2701': {
        location: 'woodlands',
        id: '1',
      },
      '2702': {
        location: 'woodlands',
        id: '2',
      },
      '2704': {
        location: 'woodlands',
        id: '3',
      },
      '4703': {
        location: 'tuas',
        id: '1',
      },
      '4712': {
        location: 'tuas',
        id: '2',
      },
      '4713': {
        location: 'tuas',
        id: '3',
      },
    };

    const cache = {
      woodlands: {} as CheckpointImages,
      tuas: {} as CheckpointImages,
    };

    const url = this.configService.get<string>('URL_TRAFFIC_IMAGES') ?? '/Traffic-Images';
    const datamallKey = this.configService.get<string>('DATAMALL_KEY') ?? '';
    const options = { headers: { AccountKey: datamallKey } };

    const trafficImagesData = await this.fetchService.json(url, options) as TrafficImagesData;

    await Promise.all(trafficImagesData.value.map(async imageData => {
      if (!(imageData.CameraID in imagesMap)) return;

      const imageMap = imagesMap[imageData.CameraID as keyof typeof imagesMap];

      const arrayBuffer = await this.fetchService.arrayBuffer(imageData.ImageLink);
      const buffer = Buffer.from(arrayBuffer);
      const base64String = buffer.toString('base64');

      cache[imageMap.location][imageMap.id] = base64String;
    }));

    Object.values(imagesMap).forEach(imageMap => {
      if (!cache[imageMap.location][imageMap.id]) throw new Error(`Missing image ${imageMap.id} for ${imageMap.location}!`);
    });

    await Promise.all(Object.keys(cache).map(async location => {
      await this.cacheManager.set<CheckpointImages>(`checkpoint_${location}`, cache[location], 1000 * 60 * 5);
    }));

    await this.cacheManager.del('checkpoint_is-caching');

    return cache;
  }
}
