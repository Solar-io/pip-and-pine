import type { Mood } from '../model';

// Six separate ink sets. Water runs from the surface to the bed.
export interface Inks {
  sky: string[];
  sun: string;
  halo: string;
  moon?: boolean;
  cloud: string;
  under: string; // the shaded foot of a cloud
  far: string; // most distant land, then nearer and nearer
  lit: string; // its sunny side
  mid: string;
  wood: string;
  near: string;
  leaf: string; // the light edge on a near tree
  mist: string;
  sheet: [string, string]; // the pond's face, from the far bank to the glass
  crest: string; // the living line of the surface
  water: string[];
  ray: string;
  ridge: string; // drowned hills
  bed: string;
  sand: string;
  shell: string;
  weed: [string, string, string];
  swell: number;
  seed: number;
  sunX: number;
}
export const moods: Record<Mood, Inks> = {
  dawn: {
    sky: ['#4f8d98', '#8dbdaa', '#f8cf97', '#ffe3ab'],
    sun: '#fff7d6', halo: '#ffc06a', cloud: '#fff0cb', under: '#f0b391',
    far: '#c99683', lit: '#f6c39a', mid: '#7ba38d', wood: '#4a8877', near: '#1d5a50', leaf: '#8cb06a', mist: '#ffeec5',
    sheet: ['#f2c898', '#5fa596'], crest: '#fff6d8',
    water: ['#4bab97', '#2c8a7d', '#1b6b69', '#134f55', '#0d3a43'],
    ray: '#ffefb0', ridge: '#114a50', bed: '#54603f', sand: '#8f8a55', shell: '#d6c58a', weed: ['#2f7f5a', '#5b9c52', '#1c5b4d'],
    swell: 2.2, seed: 3, sunX: 0.36,
  },
  day: {
    sky: ['#2489ab', '#62c0cd', '#bfe9da', '#fff0c8'],
    sun: '#fffdeb', halo: '#fff0a8', cloud: '#fffaea', under: '#f3cfa8',
    far: '#86b7b4', lit: '#b9d9bd', mid: '#7fb57c', wood: '#4c9268', near: '#23705c', leaf: '#b8cf62', mist: '#f5f3d6',
    sheet: ['#a9e0d2', '#3bb0b4'], crest: '#ffffff',
    water: ['#36bdbb', '#189db0', '#107a98', '#0d5a7c', '#0b4060'],
    ray: '#f4ffd9', ridge: '#0c5576', bed: '#c79f62', sand: '#e6c27c', shell: '#fff0c4', weed: ['#2a8f6a', '#7bb552', '#16695e'],
    swell: 3, seed: 11, sunX: 0.24,
  },
  reeds: {
    sky: ['#b5603a', '#e39345', '#f9c568', '#ffe9ad'],
    sun: '#fff4c4', halo: '#ffd264', cloud: '#ffdc93', under: '#d5824b',
    far: '#c58a4d', lit: '#eab565', mid: '#a28a42', wood: '#756f35', near: '#3c4627', leaf: '#d8ae45', mist: '#ffe3a0',
    sheet: ['#f2c06a', '#8d8f45'], crest: '#fff0b8',
    water: ['#a39a48', '#79833e', '#50693b', '#325039', '#1c3a35'],
    ray: '#ffe394', ridge: '#2c4936', bed: '#4a4226', sand: '#7c6a38', shell: '#c9ab63', weed: ['#6f8a37', '#a9a043', '#3a5a34'],
    swell: 2.4, seed: 23, sunX: 0.62,
  },
  reef: {
    sky: ['#dd5f58', '#f58a6c', '#ffbd8c', '#ffe7ba'],
    sun: '#fffbe0', halo: '#ffd97f', cloud: '#ffe4c0', under: '#f08d78',
    far: '#c4696a', lit: '#f79a7a', mid: '#8a5d6b', wood: '#2f7f77', near: '#0f5a5b', leaf: '#8fc35c', mist: '#ffd9a8',
    sheet: ['#ffbf93', '#2cc0ba'], crest: '#fffbe6',
    water: ['#30cfc4', '#13abb8', '#0b84a4', '#0b5f8b', '#0c426c'],
    ray: '#fffbd0', ridge: '#0a5c86', bed: '#c98a62', sand: '#f3c08a', shell: '#fff0d0', weed: ['#ef5a4c', '#ff9d4a', '#1b9a8a'],
    swell: 3.4, seed: 37, sunX: 0.7,
  },
  storm: {
    sky: ['#1a2734', '#34444f', '#5f6e70', '#c9b98a'],
    sun: '#f7e9b0', halo: '#e8cf83', cloud: '#5b6b72', under: '#28363f',
    far: '#5a6a6b', lit: '#8b9484', mid: '#3f5355', wood: '#2c4247', near: '#13262d', leaf: '#5f7a66', mist: '#aeb19a',
    sheet: ['#8f9684', '#38606a'], crest: '#e8f2df',
    water: ['#3c777a', '#28606a', '#1b4857', '#123344', '#0b2231'],
    ray: '#d3e6cb', ridge: '#103244', bed: '#3a4744', sand: '#5f6a5c', shell: '#a9a98a', weed: ['#5b6b34', '#87843c', '#2f4f3f'],
    swell: 8.5, seed: 51, sunX: 0.52,
  },
  night: {
    sky: ['#081428', '#0f2a48', '#1d4d66', '#6d9f98'],
    sun: '#fff6d6', halo: '#a6d9c4', moon: true, cloud: '#33617a', under: '#16364f',
    far: '#2b5f78', lit: '#7fb3b4', mid: '#1c4660', wood: '#12334c', near: '#071c2e', leaf: '#2b6673', mist: '#7fb9b3',
    sheet: ['#6d9f98', '#17465c'], crest: '#e6fff0',
    water: ['#1c5a70', '#134560', '#0c304c', '#081f38', '#051327'],
    ray: '#bdf2de', ridge: '#071d34', bed: '#1b3040', sand: '#31505a', shell: '#7fa39a', weed: ['#1f6d6a', '#3ba08a', '#123f4e'],
    swell: 2.6, seed: 71, sunX: 0.68,
  },
};
