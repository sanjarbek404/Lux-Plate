export type PhotographyStyle = 'Rustic/Dark' | 'Bright/Modern' | 'Social Media';
export type Resolution = '1K' | '2K' | '4K';

export interface Dish {
  id: string;
  name: string;
  description: string;
  category?: string;
}

export interface GeneratedImage {
  dishId: string;
  url: string;
  prompt: string;
  style: PhotographyStyle;
  resolution: Resolution;
}
