import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { Tooltip, Spin, Upload, Button } from 'antd';
import {
  UploadOutlined,
  CameraOutlined,
  DragOutlined,
  ZoomInOutlined,
  ZoomOutOutlined,
  ExpandOutlined,
  CompressOutlined,
  SlidersOutlined,
  UndoOutlined,
  BorderOutlined,
  RadiusSettingOutlined,
  ColumnWidthOutlined,
  ApartmentOutlined,
  SearchOutlined,
  ScissorOutlined,
} from '@ant-design/icons';
import PacsViewportOverlay from './PacsViewportOverlay';
import { PACS_TOOLS } from '../constants/pacs.constants';
import { screenToImage } from '../utils/viewportMapping';

const LENS_SIZE = 220;
const LENS_ZOOM = 2.5;

const toolBtn = (active, accent = '#38bdf8') => ({
  width: 30,
  height: 30,
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  background: active ? `${accent}26` : 'transparent',
  border: `1px solid ${active ? accent : 'transparent'}`,
  borderRadius: 6,
  color: active ? accent : '#94a3b8',
  cursor: 'pointer',
  fontSize: 15,
  transition: 'all 0.12s',
});

const toolbarBox = {
  position: 'absolute',
  top: '50%',
  transform: 'translateY(-50%)',
  display: 'flex',
  flexDirection: 'column',
  gap: 3,
  background: 'rgba(10, 15, 29, 0.82)',
  backdropFilter: 'blur(6px)',
  padding: 4,
  borderRadius: 8,
  border: '1px solid rgba(51, 65, 85, 0.7)',
  zIndex: 15,
  boxShadow: '0 4px 14px rgba(0,0,0,0.35)',
};

const divider = { height: 1, background: 'rgba(51,65,85,0.8)', margin: '2px 3px' };

export default function PacsViewport({
  viewportIndex = 0,
  activeViewport = 0,
  setActiveViewport,
  loading,
  imageCanvasRef,
  annotationCanvasRef,
  pan,
  zoom,
  rotation,
  flipH,
  flipV,
  activeTool,
  setActiveTool,
  isInteracting,
  onMouseDown,
  onMouseMove,
  onMouseUp,
  onMouseLeave,
  onWheel,
  onZoomIn,
  onZoomOut,
  onZoomActualPixels,
  onUndo,
  onDoubleClickZoom,
  isExpanded = false,
  onToggleExpand,
  onCaptureKeyImage,
  onOpenCrop,
  onUploadDicom,
  patientDiagnoseId,
  currentIndex,
  setCurrentIndex,
  totalSlices = 1,
  instancesCount = 0,
  isSmooth = true,
  // Ảnh & overlay
  imageDims, // { columns, rows, pixelSpacing }
  overlayProps,
  onDisplaySizeChange,
  compact = false, // trong lưới nhiều ô: ẩn 2 thanh công cụ dọc (dùng thanh trên + sidebar)
}) {
  const isActive = activeViewport === viewportIndex;
  const containerRef = useRef(null);
  const sliderTrackRef = useRef(null);
  const draggingSlider = useRef(false);
  const [displaySize, setDisplaySize] = useState({ width: 0, height: 0 });
  const lensRef = useRef(null);
  const [lens, setLens] = useState(null); // { left, top } trong khung nhìn khi đang dùng kính lúp

  // Khớp ảnh vào khung nhìn theo TỈ LỆ VẬT LÝ (cột×spacingCột : hàng×spacingHàng)
  const dimCols = imageDims?.columns;
  const dimRows = imageDims?.rows;
  const spacingRow = imageDims?.pixelSpacing?.[0];
  const spacingCol = imageDims?.pixelSpacing?.[1];
  useLayoutEffect(() => {
    const el = containerRef.current;
    if (!el) return undefined;
    const compute = () => {
      const cols = dimCols;
      const rows = dimRows;
      if (!cols || !rows) return;
      const physW = cols * (spacingCol || 1);
      const physH = rows * (spacingRow || 1);
      const availW = Math.max(50, el.clientWidth - (compact ? 24 : 96)); // chừa chỗ thanh công cụ 2 bên
      const availH = Math.max(50, el.clientHeight - (compact ? 8 : 24));
      const fit = Math.min(availW / physW, availH / physH);
      const next = { width: Math.round(physW * fit), height: Math.round(physH * fit) };
      setDisplaySize((prev) => (prev.width === next.width && prev.height === next.height ? prev : next));
    };
    compute();
    const ro = new ResizeObserver(compute);
    ro.observe(el);
    return () => ro.disconnect();
  }, [dimCols, dimRows, spacingRow, spacingCol, compact]);

  useEffect(() => {
    onDisplaySizeChange?.(displaySize);
  }, [displaySize, onDisplaySizeChange]);

  // Wheel phải đăng ký non-passive để chặn cuộn trang / zoom trình duyệt khi Ctrl+wheel
  const wheelHandlerRef = useRef(onWheel);
  wheelHandlerRef.current = onWheel;
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return undefined;
    const handler = (e) => {
      e.preventDefault();
      wheelHandlerRef.current?.(e);
    };
    el.addEventListener('wheel', handler, { passive: false });
    return () => el.removeEventListener('wheel', handler);
  }, []);

  /**
   * Kính lúp: phóng đại ×2.5 vùng quanh con trỏ, vẽ trực tiếp từ canvas ảnh gốc (không phải ảnh chụp màn hình)
   * nên giữ đúng độ phân giải; áp cùng xoay/lật/tỉ lệ pixel như khung nhìn chính.
   */
  const drawLens = (clientX, clientY) => {
    const img = imageCanvasRef.current;
    const lc = lensRef.current;
    const box = containerRef.current?.getBoundingClientRect();
    if (!img || !lc || !box || !img.offsetWidth) return;
    const rect = img.getBoundingClientRect();
    const cfg = {
      centerX: rect.left + rect.width / 2,
      centerY: rect.top + rect.height / 2,
      layoutW: img.offsetWidth,
      layoutH: img.offsetHeight,
      W: img.width,
      H: img.height,
      zoom,
      rotation,
      flipH,
      flipV,
    };
    const p = screenToImage({ clientX, clientY }, cfg);
    const dpr = window.devicePixelRatio || 1;
    const size = Math.round(LENS_SIZE * dpr);
    if (lc.width !== size) lc.width = size;
    if (lc.height !== size) lc.height = size;
    const ctx = lc.getContext('2d');
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.fillStyle = '#000';
    ctx.fillRect(0, 0, size, size);
    ctx.imageSmoothingEnabled = isSmooth;
    ctx.translate(size / 2, size / 2);
    ctx.rotate((rotation * Math.PI) / 180);
    ctx.scale(flipH ? -1 : 1, flipV ? -1 : 1);
    ctx.scale(((cfg.layoutW * zoom) / cfg.W) * LENS_ZOOM * dpr, ((cfg.layoutH * zoom) / cfg.H) * LENS_ZOOM * dpr);
    ctx.drawImage(img, -p.x, -p.y);
    const ann = annotationCanvasRef.current;
    if (ann?.width) ctx.drawImage(ann, -p.x, -p.y, cfg.W, cfg.H);
    setLens({ left: clientX - box.left, top: clientY - box.top });
  };

  const isMagnify = activeTool === PACS_TOOLS.MAGNIFY;
  const handleMouseDownWrap = (e) => {
    if (isMagnify && e.button === 0) {
      setActiveViewport(viewportIndex);
      drawLens(e.clientX, e.clientY);
      const move = (ev) => drawLens(ev.clientX, ev.clientY);
      const up = () => {
        setLens(null);
        window.removeEventListener('mousemove', move);
        window.removeEventListener('mouseup', up);
      };
      window.addEventListener('mousemove', move);
      window.addEventListener('mouseup', up);
      return;
    }
    onMouseDown?.(e);
  };

  const getCursor = () => {
    switch (activeTool) {
      case PACS_TOOLS.PAN:
        return 'grab';
      case PACS_TOOLS.LENGTH:
      case PACS_TOOLS.ANGLE:
      case PACS_TOOLS.ROI_ELLIPSE:
      case PACS_TOOLS.ROI_RECT:
        return 'crosshair';
      case PACS_TOOLS.WW_WL:
        return 'ns-resize';
      case PACS_TOOLS.ZOOM:
        return 'zoom-in';
      case PACS_TOOLS.MAGNIFY:
        return lens ? 'none' : 'zoom-in';
      default:
        return 'default';
    }
  };

  const seekSlider = (clientY) => {
    if (totalSlices <= 1 || !sliderTrackRef.current) return;
    const rect = sliderTrackRef.current.getBoundingClientRect();
    const ratio = Math.max(0, Math.min(1, (clientY - rect.top) / rect.height));
    setCurrentIndex(Math.round(ratio * (totalSlices - 1)));
  };

  // Đăng ký 1 lần (trước đây gỡ/gắn lại listener của window ở MỖI lần render)
  const seekSliderRef = useRef(seekSlider);
  seekSliderRef.current = seekSlider;
  useEffect(() => {
    const move = (e) => draggingSlider.current && seekSliderRef.current(e.clientY);
    const up = () => {
      draggingSlider.current = false;
    };
    window.addEventListener('mousemove', move);
    window.addEventListener('mouseup', up);
    return () => {
      window.removeEventListener('mousemove', move);
      window.removeEventListener('mouseup', up);
    };
  }, []);

  const sliderPercent = totalSlices > 1 ? (currentIndex / (totalSlices - 1)) * 100 : 0;
  const stop = (fn) => (e) => {
    e.stopPropagation();
    fn?.();
  };
  const hasImage = displaySize.width > 0 && (overlayProps?.hasFull || overlayProps?.hasPreview);

  return (
    <div
      ref={containerRef}
      onClick={() => setActiveViewport(viewportIndex)}
      onDoubleClick={onDoubleClickZoom}
      onMouseDown={handleMouseDownWrap}
      onMouseMove={isMagnify ? undefined : onMouseMove}
      onMouseUp={onMouseUp}
      onMouseLeave={onMouseLeave}
      onContextMenu={(e) => e.preventDefault()}
      style={{
        position: 'relative',
        flex: 1,
        minWidth: 0,
        display: 'flex',
        justifyContent: 'center',
        alignItems: 'center',
        backgroundColor: '#000',
        overflow: 'hidden',
        outline: compact ? 'none' : isActive ? '1.5px solid rgba(245, 158, 11, 0.85)' : '1px solid #111827',
        outlineOffset: -1.5,
        cursor: getCursor(),
        userSelect: 'none',
      }}
    >
      {loading && (
        <div style={{ position: 'absolute', zIndex: 30 }}>
          <Spin size="large" />
        </div>
      )}

      {/* Ảnh + chú thích (cùng phép biến đổi) */}
      <div
        style={{
          position: 'relative',
          width: displaySize.width || undefined,
          height: displaySize.height || undefined,
          visibility: hasImage || overlayProps?.decodeInfo ? 'visible' : 'hidden',
          transform: `translate(${pan.x}px, ${pan.y}px) scale(${zoom}) rotate(${rotation}deg) scaleX(${flipH ? -1 : 1}) scaleY(${flipV ? -1 : 1})`,
          transformOrigin: 'center center',
          transition: isInteracting?.current ? 'none' : 'transform 0.06s ease-out',
        }}
      >
        <canvas
          ref={imageCanvasRef}
          style={{
            display: 'block',
            width: '100%',
            height: '100%',
            imageRendering: isSmooth ? 'auto' : 'pixelated',
          }}
        />
        <canvas
          ref={annotationCanvasRef}
          style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', pointerEvents: 'none' }}
        />
      </div>

      {/* Kính lúp */}
      <canvas
        ref={lensRef}
        style={{
          position: 'absolute',
          left: (lens?.left ?? 0) - LENS_SIZE / 2,
          top: (lens?.top ?? 0) - LENS_SIZE / 2,
          width: LENS_SIZE,
          height: LENS_SIZE,
          borderRadius: '50%',
          border: '2px solid rgba(56, 189, 248, 0.9)',
          boxShadow: '0 6px 24px rgba(0,0,0,0.7)',
          pointerEvents: 'none',
          zIndex: 25,
          display: lens ? 'block' : 'none',
        }}
      />

      {overlayProps && instancesCount > 0 && overlayProps.showOverlay !== false && (
        <PacsViewportOverlay
          {...overlayProps}
          zoom={zoom}
          rotation={rotation}
          flipH={flipH}
          flipV={flipV}
          displaySize={displaySize}
        />
      )}

      {/* Thanh công cụ trái: điều hướng & hiển thị */}
      {instancesCount > 0 && !compact && (
        <div style={{ ...toolbarBox, left: 8 }} onMouseDown={(e) => e.stopPropagation()}>
          <Tooltip title="Kéo ảnh (Pan) · chuột giữa" placement="right">
            <button onClick={stop(() => setActiveTool(PACS_TOOLS.PAN))} style={toolBtn(activeTool === PACS_TOOLS.PAN)}>
              <DragOutlined />
            </button>
          </Tooltip>
          <Tooltip title="Chỉnh WW/WL · chuột phải kéo" placement="right">
            <button onClick={stop(() => setActiveTool(PACS_TOOLS.WW_WL))} style={toolBtn(activeTool === PACS_TOOLS.WW_WL)}>
              <SlidersOutlined />
            </button>
          </Tooltip>
          <Tooltip title={`Kính lúp ×${LENS_ZOOM} · giữ chuột trái (M)`} placement="right">
            <button onClick={stop(() => setActiveTool(PACS_TOOLS.MAGNIFY))} style={toolBtn(isMagnify)}>
              <SearchOutlined />
            </button>
          </Tooltip>
          <div style={divider} />
          <Tooltip title="Phóng to · Ctrl + cuộn" placement="right">
            <button onClick={stop(onZoomIn)} style={toolBtn(false)}>
              <ZoomInOutlined />
            </button>
          </Tooltip>
          <Tooltip title="Thu nhỏ" placement="right">
            <button onClick={stop(onZoomOut)} style={toolBtn(false)}>
              <ZoomOutOutlined />
            </button>
          </Tooltip>
          <Tooltip title="Zoom 1:1 (mỗi pixel ảnh = 1 pixel màn hình)" placement="right">
            <button onClick={stop(onZoomActualPixels)} style={{ ...toolBtn(false), fontSize: 10.5, fontWeight: 800 }}>
              1:1
            </button>
          </Tooltip>
          <div style={divider} />
          <Tooltip title={isExpanded ? 'Thu gọn khung nhìn' : 'Mở rộng toàn khung nhìn'} placement="right">
            <button onClick={stop(onToggleExpand)} style={toolBtn(isExpanded)}>
              {isExpanded ? <CompressOutlined /> : <ExpandOutlined />}
            </button>
          </Tooltip>
        </div>
      )}

      {/* Thanh công cụ phải: đo đạc */}
      {instancesCount > 0 && !compact && (
        <div style={{ ...toolbarBox, right: 26 }} onMouseDown={(e) => e.stopPropagation()}>
          <Tooltip title="Đo khoảng cách" placement="left">
            <button onClick={stop(() => setActiveTool(PACS_TOOLS.LENGTH))} style={toolBtn(activeTool === PACS_TOOLS.LENGTH, '#22c55e')}>
              <ColumnWidthOutlined />
            </button>
          </Tooltip>
          <Tooltip title="Đo góc (3 điểm)" placement="left">
            <button onClick={stop(() => setActiveTool(PACS_TOOLS.ANGLE))} style={toolBtn(activeTool === PACS_TOOLS.ANGLE, '#f59e0b')}>
              <ApartmentOutlined />
            </button>
          </Tooltip>
          <Tooltip title="ROI elip (diện tích, Mean/SD HU)" placement="left">
            <button onClick={stop(() => setActiveTool(PACS_TOOLS.ROI_ELLIPSE))} style={toolBtn(activeTool === PACS_TOOLS.ROI_ELLIPSE, '#38bdf8')}>
              <RadiusSettingOutlined />
            </button>
          </Tooltip>
          <Tooltip title="ROI chữ nhật" placement="left">
            <button onClick={stop(() => setActiveTool(PACS_TOOLS.ROI_RECT))} style={toolBtn(activeTool === PACS_TOOLS.ROI_RECT, '#c084fc')}>
              <BorderOutlined />
            </button>
          </Tooltip>
          <Tooltip title="Hoàn tác số đo cuối (Ctrl+Z)" placement="left">
            <button onClick={stop(onUndo)} style={toolBtn(false)}>
              <UndoOutlined />
            </button>
          </Tooltip>
          <div style={divider} />
          {onOpenCrop && (
            <Tooltip title="Cắt vùng ảnh (Crop ROI)" placement="left">
              <button onClick={stop(onOpenCrop)} style={{ ...toolBtn(false), color: '#f59e0b' }}>
                <ScissorOutlined />
              </button>
            </Tooltip>
          )}
          <Tooltip title="Chụp ảnh Key (Space)" placement="left">
            <button onClick={stop(onCaptureKeyImage)} style={{ ...toolBtn(false), color: '#4ade80' }}>
              <CameraOutlined />
            </button>
          </Tooltip>
        </div>
      )}

      {/* Thanh cuộn lát cắt (kéo được) */}
      {totalSlices > 1 && (
        <div
          ref={sliderTrackRef}
          onMouseDown={(e) => {
            e.stopPropagation();
            draggingSlider.current = true;
            seekSlider(e.clientY);
          }}
          style={{
            position: 'absolute',
            right: 6,
            top: compact ? 12 : 48,
            bottom: compact ? 12 : 48,
            width: 12,
            background: 'rgba(30, 41, 59, 0.55)',
            borderRadius: 6,
            cursor: 'pointer',
            zIndex: 15,
          }}
        >
          <Tooltip title={`Ảnh ${currentIndex + 1}/${totalSlices}`} placement="left" open={draggingSlider.current || undefined}>
            <div
              style={{
                position: 'absolute',
                left: -2,
                top: `calc(${sliderPercent}% - 9px)`,
                width: 16,
                height: 18,
                background: '#0ea5e9',
                borderRadius: 4,
                boxShadow: '0 0 6px rgba(14,165,233,0.7)',
              }}
            />
          </Tooltip>
        </div>
      )}

      {/* Trạng thái trống */}
      {!loading && instancesCount === 0 && (
        // Phủ giữa khung (absolute) để không bị khung ảnh rỗng bên cạnh đẩy lệch sang phải trên màn hẹp
        <div
          style={{
            position: 'absolute',
            inset: 0,
            zIndex: 5,
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            textAlign: 'center',
            color: '#94a3b8',
            padding: '0 16px',
          }}
        >
          <p style={{ fontSize: 15, marginBottom: 6, color: '#e2e8f0', fontWeight: 600 }}>
            {patientDiagnoseId ? 'Chưa có ảnh DICOM cho ca này' : 'Chế độ đọc PACS độc lập (không liên kết bệnh nhân)'}
          </p>
          <p style={{ fontSize: 12, marginBottom: 14, color: '#64748b' }}>
            {patientDiagnoseId
              ? 'Tải lên file .dcm hoặc .zip xuất từ máy chụp / PACS'
              : 'Chọn trực tiếp file .dcm / .dicom từ máy để xem và đo đạc'}
          </p>
          <Upload
            multiple
            showUploadList={false}
            beforeUpload={onUploadDicom}
            accept={patientDiagnoseId ? '.dcm,.dicom,.zip' : '.dcm,.dicom,.pdf,.png,.jpg,.jpeg,.mp4'}
          >
            <Button type="primary" icon={<UploadOutlined />}>
              {patientDiagnoseId ? 'Tải lên file DICOM (.dcm / .zip)' : 'Mở file DICOM từ máy (.dcm)'}
            </Button>
          </Upload>
        </div>
      )}
    </div>
  );
}
