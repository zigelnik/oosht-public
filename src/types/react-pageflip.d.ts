declare module 'react-pageflip' {
  import { Component, RefObject } from 'react';

  interface HTMLFlipBookProps {
    width: number;
    height: number;
    size?: string;
    minWidth?: number;
    maxWidth?: number;
    minHeight?: number;
    maxHeight?: number;
    drawShadow?: boolean;
    flippingTime?: number;
    usePortrait?: boolean;
    startPage?: number;
    showCover?: boolean;
    autoSize?: boolean;
    maxShadowOpacity?: number;
    mobileScrollSupport?: boolean;
    clickEventForward?: boolean;
    useMouseEvents?: boolean;
    swipeDistance?: number;
    showPageCorners?: boolean;
    disableFlipByClick?: boolean;
    className?: string;
    style?: React.CSSProperties;
    onFlip?: (e: any) => void;
    onChangeOrientation?: (e: any) => void;
    onChangeState?: (e: any) => void;
    onInit?: (e: any) => void;
    onUpdate?: (e: any) => void;
    children?: React.ReactNode;
    startZIndex?: number;
    ref?: RefObject<any>;
  }

  export default class HTMLFlipBook extends Component<HTMLFlipBookProps> {}
} 