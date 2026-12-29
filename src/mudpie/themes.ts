// Six places in one valley, and one summer's end between them.
import type { Place } from './tracks';

export interface Theme {
  grass: string; // the open ground
  shade: string;
  sun: string;
  blades: [string, string];
  verge: string; // where the grass gives out
  dirt: string;
  rut: string;
  crown: string; // dry dirt between the ruts
  dust: string; // what the wheels throw up
  fence: 'tyre' | 'log' | 'brick' | 'snow';
  paint: [string, string]; // the barrier's two colours
  flags: string[];
  water: [string, string]; // deep and lit
  mud: [string, string];
  dark: number; // how far night has come
  wash: [string, number]; // one ink over everything at the end
  sky: 'none' | 'leaves' | 'smoke' | 'mist' | 'snow' | 'lanterns';
}
export const themes: Record<Place, Theme> = {
  orchard: {
    grass: '#86b04a', shade: '#5f8f3a', sun: '#b3cb62', blades: ['#557f33', '#c4d877'], verge: '#c8a463',
    dirt: '#b87b49', rut: '#6f4126', crown: '#d8a56d', dust: '#e3bd8a', fence: 'tyre', paint: ['#fff0cf', '#dd4a2c'],
    flags: ['#f36533', '#ffc45e', '#fff3d6', '#2f8f83'], water: ['#2f7f93', '#8fd3d2'], mud: ['#4a2b1c', '#8a5a3a'], dark: 0, wash: ['#ffcf7a', 0.05], sky: 'leaves',
  },
  pond: {
    grass: '#5da568', shade: '#3c8357', sun: '#93c573', blades: ['#35744c', '#a9d584'], verge: '#b99f62',
    dirt: '#a87650', rut: '#61402c', crown: '#cd9f73', dust: '#dcbd93', fence: 'tyre', paint: ['#fff4d8', '#1f8a8c'],
    flags: ['#1f8a8c', '#ffc45e', '#fff3d6', '#f0714a'], water: ['#1f7f94', '#8edcd6'], mud: ['#43291d', '#80573b'], dark: 0, wash: ['#bfeadf', 0.05], sky: 'none',
  },
  kiln: {
    grass: '#dba765', shade: '#bd834a', sun: '#efca8a', blades: ['#a06c3a', '#8f9a4c'], verge: '#c98851',
    dirt: '#b9603a', rut: '#6b2c1c', crown: '#dc8a5a', dust: '#efb488', fence: 'brick', paint: ['#ffe9c6', '#8e3323'],
    flags: ['#ffe9c6', '#e2502f', '#2c6b72', '#ffbf43'], water: ['#3a7f86', '#9fd6cc'], mud: ['#4b1f15', '#8d4a30'], dark: 0, wash: ['#ff9a4d', 0.08], sky: 'smoke',
  },
  bog: {
    grass: '#6b8a58', shade: '#466a4b', sun: '#93a866', blades: ['#38593f', '#a9b86e'], verge: '#7d6a49',
    dirt: '#80593f', rut: '#3c251a', crown: '#a67f5b', dust: '#b99a78', fence: 'log', paint: ['#c79a62', '#8d6239'],
    flags: ['#e0b04a', '#d9613a', '#e9e0bd', '#4c8a7a'], water: ['#33584f', '#83ab91'], mud: ['#2c1a13', '#6b4732'], dark: 0.05, wash: ['#9fc0a8', 0.1], sky: 'mist',
  },
  frost: {
    grass: '#e3edf0', shade: '#b9d0da', sun: '#fbfdf8', blades: ['#a5c0cc', '#ffffff'], verge: '#c0b7ae',
    dirt: '#96705a', rut: '#513a31', crown: '#bb9a82', dust: '#e8dcd0', fence: 'snow', paint: ['#d8432e', '#fff6e4'],
    flags: ['#d8432e', '#fff6e4', '#1f6f86', '#ffbf43'], water: ['#3f8fb0', '#c4ecf2'], mud: ['#3f2c26', '#7d6053'], dark: 0, wash: ['#bfe0f5', 0.06], sky: 'snow',
  },
  night: {
    grass: '#2e5650', shade: '#1b3b41', sun: '#4b7a5b', blades: ['#1a3a3c', '#6c9a66'], verge: '#6a5b49',
    dirt: '#9a6a48', rut: '#472a20', crown: '#c4946a', dust: '#c9a27c', fence: 'tyre', paint: ['#ffe7b0', '#e2502f'],
    flags: ['#ffc45e', '#ff7a4a', '#fff0c8', '#5ec2b0'], water: ['#1c4f68', '#7cc4cf'], mud: ['#2f1b16', '#6e4431'], dark: 0.4, wash: ['#1c2f5c', 0.12], sky: 'lanterns',
  },
};
