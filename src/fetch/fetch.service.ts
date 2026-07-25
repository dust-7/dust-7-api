import { Injectable } from '@nestjs/common';

@Injectable()
export class FetchService {
  private async fetcher(url: string, options?: RequestInit) {
    const response = await fetch(url, options);

    if (!response.ok) {
      const body = await response.text();

      throw new Error(`Failed to fetch from ${url} (${response.status} - ${body})`);
    }

    return response;
  }

  async arrayBuffer(url: string, options?: RequestInit) {
    const response = await this.fetcher(url, options);

    return await response.arrayBuffer();
  }

  async json(url: string, options?: RequestInit) {
    const response = await this.fetcher(url, options);

    return await response.json() as unknown;
  }

  async text(url: string, options?: RequestInit) {
    const response = await this.fetcher(url, options);

    return await response.text();
  }
}
