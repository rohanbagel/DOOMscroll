import { useWindowDimensions } from 'react-native';

export function useCompactViewport() {
  const { width, height } = useWindowDimensions();
  return width < 360 || height < 800;
}
