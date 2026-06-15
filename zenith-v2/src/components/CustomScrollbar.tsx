import React, { useState, useEffect, useCallback, useRef } from 'react';

interface CustomScrollbarProps {
  containerRef: React.RefObject<HTMLDivElement>;
  direction: 'vertical' | 'horizontal';
  totalSize: number;
  onScroll?: (position: number) => void;
}

export function CustomScrollbar({ containerRef, direction, totalSize, onScroll }: CustomScrollbarProps) {
  const [thumbSize, setThumbSize] = useState(20);
  const [thumbPos, setThumbPos] = useState(0);
  const [isDragging, setIsDragging] = useState(false);
  const trackRef = useRef<HTMLDivElement>(null);
  const thumbSizeRef = useRef(20);
  useEffect(() => { thumbSizeRef.current = thumbSize; }, [thumbSize]);

  const isVertical = direction === 'vertical';

  const updateThumbPosition = useCallback(() => {
    if (!containerRef.current || !trackRef.current) return;
    const { scrollTop, scrollHeight, clientHeight, scrollLeft, scrollWidth, clientWidth } = containerRef.current;
    
    if (isVertical) {
      const trackSize = trackRef.current.clientHeight;
      const tSize = Math.max(30, (clientHeight / totalSize) * trackSize);
      setThumbSize(tSize);
      const maxScroll = totalSize - clientHeight;
      const maxThumbPos = trackSize - tSize;
      const pos = maxScroll > 0 ? (scrollTop / maxScroll) * maxThumbPos : 0;
      setThumbPos(pos);
    } else {
      const trackSize = trackRef.current.clientWidth;
      const tSize = Math.max(30, (clientWidth / totalSize) * trackSize);
      setThumbSize(tSize);
      const maxScroll = totalSize - clientWidth;
      const maxThumbPos = trackSize - tSize;
      const pos = maxScroll > 0 ? (scrollLeft / maxScroll) * maxThumbPos : 0;
      setThumbPos(pos);
    }
  }, [containerRef, isVertical, totalSize]);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    el.addEventListener('scroll', updateThumbPosition);
    window.addEventListener('resize', updateThumbPosition);
    // Initial update
    updateThumbPosition();

    return () => {
      el.removeEventListener('scroll', updateThumbPosition);
      window.removeEventListener('resize', updateThumbPosition);
    };
  }, [containerRef, updateThumbPosition]);

  const handlePointerDown = (e: React.PointerEvent) => {
    e.preventDefault();
    setIsDragging(true);
    
    const startPos = isVertical ? e.clientY : e.clientX;
    const startScroll = isVertical ? containerRef.current?.scrollTop || 0 : containerRef.current?.scrollLeft || 0;

    const handlePointerMove = (moveEvent: PointerEvent) => {
      if (!containerRef.current || !trackRef.current) return;
      const delta = (isVertical ? moveEvent.clientY : moveEvent.clientX) - startPos;
      
      const trackSize = isVertical ? trackRef.current.clientHeight : trackRef.current.clientWidth;
      const maxScroll = totalSize - (isVertical ? containerRef.current.clientHeight : containerRef.current.clientWidth);
      const maxThumbPos = trackSize - thumbSizeRef.current;
      
      if (maxThumbPos <= 0) return;
      
      const scrollDelta = (delta / maxThumbPos) * maxScroll;
      let newScroll = startScroll + scrollDelta;
      if (newScroll < 0) newScroll = 0;
      if (newScroll > maxScroll) newScroll = maxScroll;
      
      if (isVertical) {
        containerRef.current.scrollTop = newScroll;
      } else {
        containerRef.current.scrollLeft = newScroll;
      }
      
      if (onScroll) onScroll(newScroll);
    };

    const handlePointerUp = () => {
      setIsDragging(false);
      window.removeEventListener('pointermove', handlePointerMove);
      window.removeEventListener('pointerup', handlePointerUp);
    };

    window.addEventListener('pointermove', handlePointerMove);
    window.addEventListener('pointerup', handlePointerUp);
  };

  const trackClick = (e: React.MouseEvent) => {
    if (e.target !== trackRef.current || !containerRef.current) return;
    const rect = trackRef.current.getBoundingClientRect();
    const clickPos = isVertical ? e.clientY - rect.top : e.clientX - rect.left;
    
    const trackSize = isVertical ? trackRef.current.clientHeight : trackRef.current.clientWidth;
    const maxScroll = totalSize - (isVertical ? containerRef.current.clientHeight : containerRef.current.clientWidth);
    const posRatio = clickPos / trackSize;
    
    if (isVertical) {
      containerRef.current.scrollTop = posRatio * maxScroll;
    } else {
      containerRef.current.scrollLeft = posRatio * maxScroll;
    }
  };

  if (isVertical) {
    return (
      <div 
        ref={trackRef}
        onPointerDown={trackClick}
        className="absolute right-0 top-0 bottom-0 w-3.5 bg-[#f3f4f6] border-l border-[#d0d0d0] z-[200] hover:bg-[#e8e8e8] transition-colors"
      >
        <div 
          onPointerDown={handlePointerDown}
          className="absolute w-[8px] left-[2px] bg-[#a0a0a0] rounded-full cursor-pointer hover:bg-[#787878] transition-colors"
          style={{ 
            height: thumbSize, 
            top: thumbPos,
            backgroundColor: isDragging ? '#606060' : undefined
          }}
        />
      </div>
    );
  }

  return (
    <div 
      ref={trackRef}
      onPointerDown={trackClick}
      className="absolute bottom-0 left-0 right-0 h-3.5 bg-[#f3f4f6] border-t border-[#d0d0d0] z-[200] hover:bg-[#e8e8e8] transition-colors"
    >
      <div 
        onPointerDown={handlePointerDown}
        className="absolute h-[8px] top-[2px] bg-[#a0a0a0] rounded-full cursor-pointer hover:bg-[#787878] transition-colors"
        style={{ 
          width: thumbSize, 
          left: thumbPos,
          backgroundColor: isDragging ? '#606060' : undefined
        }}
      />
    </div>
  );
}
