// What each space shows. Painted on the road at 100 units to a space, and reused in the panel.
import { EDGE } from './folk';
import { type Brush, cut, oval } from './ink';

const SHAPES = {
  coin: (c: Brush) => {
    oval(c, EDGE, 0, 0, 27);
    oval(c, '#fff0b8', 0, 0, 23.5);
    oval(c, '#ffd257', 0, 0, 18.5);
    cut(c, null, 'M8-7Q5-12-1-11.500-9-11-8-5 -7-1 1 0 9 1.500 8.500 6.500 7 12-1 11.500-7 11-9 6.500M0-17V17', '#8a4c12', 4.2);
  },
  letter: (c: Brush) => {
    cut(c, '#ffffff', 'M-28-18H28V19H-28Z', EDGE, 4);
    cut(c, '#f0862b', 'M-28-18 0 6 28-18Z', EDGE, 4);
    oval(c, '#c93d2e', 0, 5, 7);
  },
  basket: (c: Brush) => {
    cut(c, null, 'M-18-2Q-16-27 0-27 16-27 18-2', EDGE, 4.5);
    for (const [x, y] of [
      [-10, -6],
      [9, -7],
      [0, -11],
    ]) {
      oval(c, EDGE, x, y, 10.5);
      oval(c, '#d8362a', x, y, 7.8);
    }
    cut(c, '#ffd98a', 'M-25-3H25L18 23H-18Z', EDGE, 4);
    cut(c, null, 'M-20 8H20', '#a9692c', 3.5);
  },
  stall: (c: Brush) => {
    cut(c, '#c98a4a', 'M-23 2H23V24H-23Z', EDGE, 4);
    cut(c, null, 'M-22-6V4M22-6V4', EDGE, 5);
    cut(
      c,
      '#fffaec',
      'M-25-25H25L31-6Q26 3 20.700-5 15.500 3 10.300-5 5 3 0-5-5 3-10.300-5-15.500 3-20.700-5-26 3-31-6Z',
      EDGE,
      4,
    );
    cut(
      c,
      '#c32f22',
      'M-22-23H-13L-15.500-3Q-20 1-20.700-5-24-1-28-5ZM-4-23H5L5.500-3Q2 0 0-5-3 0-5-3ZM14-23H23L28-5Q24-1 20.700-5 19 0 15.500-3Z',
    );
  },
  hall: (c: Brush) => {
    cut(c, '#fffaec', 'M-28-8 0-28 28-8ZM-25 16H25V25H-25Z', EDGE, 4);
    cut(c, '#fffaec', 'M-20-7H-11V16H-20ZM-4.500-7H4.500V16H-4.500ZM11-7H20V16H11Z', EDGE, 3.5);
    oval(c, '#c32f22', 0, -15, 4.5);
  },
  up: (c: Brush) => {
    cut(c, '#fffaec', 'M0-29 27-2H12V25H-12V-2H-27Z', EDGE, 4.5);
    cut(c, '#2a8f83', 'M0-20 16-6H7V20H-7V-6H-16Z');
  },
  chest: (c: Brush) => {
    cut(c, '#a9692c', 'M-27-4H27V23H-27Z', EDGE, 4);
    cut(c, '#c98a4a', 'M-27-4Q-28-25-10-25H10Q28-25 27-4Z', EDGE, 4);
    cut(c, null, 'M-15-24V22M15-24V22', '#ffd257', 5);
    cut(c, '#ffd257', 'M-8-10H8V7Q0 13-8 7Z', EDGE, 3.5);
    oval(c, EDGE, 0, -1, 3);
  },
  bill: (c: Brush) => {
    cut(c, '#fffaec', 'M-19-26H19V25L12 19 6 25 0 19-6 25-12 19-19 25Z', EDGE, 4);
    cut(c, null, 'M-11-15H11M-11-5H11', '#8c7a6a', 4);
    cut(c, null, 'M-9 7H9', '#c32f22', 6);
  },
  cradle: (c: Brush) => {
    cut(c, '#ffffff', 'M-25-4Q-27-27-4-26L2-4Z', EDGE, 4);
    cut(c, '#e2607f', 'M-27-5H27Q25 14 10 15H-10Q-25 14-27-5Z', EDGE, 4);
    cut(c, null, 'M-24 17Q0 30 24 17', EDGE, 5.5);
  },
  tools: (c: Brush) => {
    c.save();
    c.rotate(-0.7);
    cut(c, '#d49a5a', 'M-4-10H4V28H-4Z', EDGE, 3.5);
    cut(c, '#5c6b78', 'M-18-24H12Q19-24 19-16V-10H-18Z', EDGE, 3.5);
    c.restore();
  },
  fork: (c: Brush) => {
    cut(c, null, 'M0 27V6L-19-14M0 6 19-14', EDGE, 15);
    cut(c, null, 'M0 27V6L-19-14M0 6 19-14', '#fffaec', 8);
    cut(c, '#fffaec', 'M-31-26-9-23-28-4ZM31-26 9-23 28-4Z', EDGE, 3.5);
  },
  gate: (c: Brush) => {
    cut(c, '#c93d2e', 'M-28 20V-26H-19V-14H19V-26H28V20H19V-4H-19V20Z', EDGE, 4);
    cut(c, null, 'M-14-9H14', '#fffaec', 4);
  },
  stop: (c: Brush) => {
    cut(c, '#fffaec', 'M-13-31H13L31-13V13L13 31H-13L-31 13V-13Z', EDGE, 3);
    cut(c, '#c32f22', 'M-11-26H11L26-11V11L11 26H-11L-26 11V-11Z');
    c.fillStyle = '#fffaec';
    c.font = '800 17px system-ui, sans-serif';
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillText('STOP', 0, 1);
  },
};
export type Icon = keyof typeof SHAPES;
export const ICONS: Record<Icon, (c: Brush) => void> = SHAPES;
