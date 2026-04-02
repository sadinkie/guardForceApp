import { useContext } from 'react';
import { TextSizeContext } from '../typography/TextSizeProvider';

export const useTextSize = () => {
  return useContext(TextSizeContext);
};
