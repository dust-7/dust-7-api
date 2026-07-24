import { Test, TestingModule } from '@nestjs/testing';
import { ConfigModule } from '@nestjs/config';
import { HttpException } from '@nestjs/common';
import { CheckpointController } from './checkpoint.controller';
import { CheckpointService } from './checkpoint.service';

describe('CheckpointController', () => {
  let controller: CheckpointController;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      imports: [ConfigModule.forRoot()],
      controllers: [CheckpointController],
      providers: [
        {
          provide: CheckpointService,
          useValue: {
            get: jest.fn().mockImplementation(async (location: string) => (['foo', 'bar'])),
          },
        },
      ],
    }).compile();

    controller = module.get<CheckpointController>(CheckpointController);
  });

  describe('get', () => {
    it('should return with an image array for a valid location', async () => {
      const expectedResponse = ['foo', 'bar'];

      await expect(controller.get('woodlands')).resolves.toEqual(expectedResponse);
    });

    it('should throw error if location is invalid', async () => {
      try {
        await controller.get('foo');
      } catch (error) {
        expect(error).toBeInstanceOf(HttpException);
      }
    });
  });
});
