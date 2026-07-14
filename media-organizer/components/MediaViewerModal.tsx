import React, { useEffect, useRef, useState } from 'react';
import {
  Dimensions,
  FlatList,
  Modal,
  Pressable,
  StyleSheet,
  View,
  type ListRenderItemInfo,
} from 'react-native';
import { Feather } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { useVideoPlayer, VideoView } from 'expo-video';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { MediaItem } from '@/types/media';

interface MediaViewerModalProps {
  items: MediaItem[];
  initialIndex: number | null;
  getUri: (item: MediaItem) => string;
  onClose: () => void;
}

/**
 * Full-screen preview overlay opened by tapping a thumbnail in the folder
 * grid. Photos render full-size in a simple, interactive <Image>; videos
 * play using expo-video with native playback controls. The user can move
 * between items either by swiping (a horizontally paging list) or by
 * tapping the prev/next arrow buttons.
 */
export function MediaViewerModal({ items, initialIndex, getUri, onClose }: MediaViewerModalProps) {
  const insets = useSafeAreaInsets();
  const listRef = useRef<FlatList<MediaItem>>(null);
  const [index, setIndex] = useState(initialIndex ?? 0);
  const [screenWidth, setScreenWidth] = useState(() => Dimensions.get('window').width);

  const visible = initialIndex !== null;

  useEffect(() => {
    if (initialIndex !== null) {
      setIndex(initialIndex);
    }
  }, [initialIndex]);

  useEffect(() => {
    const subscription = Dimensions.addEventListener('change', ({ window }) => {
      setScreenWidth(window.width);
    });
    return () => subscription.remove();
  }, []);

  function goTo(nextIndex: number) {
    if (nextIndex < 0 || nextIndex >= items.length) return;
    setIndex(nextIndex);
    listRef.current?.scrollToIndex({ index: nextIndex, animated: true });
  }

  function renderPage({ item, index: pageIndex }: ListRenderItemInfo<MediaItem>) {
    const uri = getUri(item);
    return (
      <View style={[styles.page, { width: screenWidth }]}>
        {item.type === 'video' ? (
          pageIndex === index ? (
            <VideoPlayerView uri={uri} />
          ) : null
        ) : (
          <Image source={{ uri }} style={styles.media} contentFit="contain" />
        )}
      </View>
    );
  }

  return (
    <Modal visible={visible} animationType="fade" onRequestClose={onClose}>
      <View style={styles.container}>
        {visible ? (
          <FlatList
            ref={listRef}
            data={items}
            horizontal
            pagingEnabled
            showsHorizontalScrollIndicator={false}
            keyExtractor={(item) => item.id}
            initialScrollIndex={index}
            getItemLayout={(_, i) => ({ length: screenWidth, offset: screenWidth * i, index: i })}
            onMomentumScrollEnd={(e) => {
              const newIndex = Math.round(e.nativeEvent.contentOffset.x / screenWidth);
              setIndex(newIndex);
            }}
            renderItem={renderPage}
          />
        ) : null}

        <Pressable
          onPress={onClose}
          hitSlop={12}
          style={[styles.closeButton, { top: insets.top + 12 }]}
        >
          <Feather name="x" size={22} color="#ffffff" />
        </Pressable>

        {items.length > 1 ? (
          <>
            <Pressable
              onPress={() => goTo(index - 1)}
              disabled={index === 0}
              hitSlop={12}
              style={[styles.navButton, styles.navButtonLeft, index === 0 && styles.navButtonDisabled]}
            >
              <Feather name="chevron-left" size={26} color="#ffffff" />
            </Pressable>
            <Pressable
              onPress={() => goTo(index + 1)}
              disabled={index === items.length - 1}
              hitSlop={12}
              style={[
                styles.navButton,
                styles.navButtonRight,
                index === items.length - 1 && styles.navButtonDisabled,
              ]}
            >
              <Feather name="chevron-right" size={26} color="#ffffff" />
            </Pressable>
          </>
        ) : null}
      </View>
    </Modal>
  );
}

function VideoPlayerView({ uri }: { uri: string }) {
  const player = useVideoPlayer(uri, (instance) => {
    instance.play();
  });

  return (
    <VideoView
      player={player}
      style={styles.media}
      contentFit="contain"
      nativeControls
      allowsFullscreen
    />
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#000000',
  },
  page: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  media: {
    width: '100%',
    height: '100%',
  },
  closeButton: {
    position: 'absolute',
    right: 16,
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(255,255,255,0.15)',
  },
  navButton: {
    position: 'absolute',
    top: '50%',
    marginTop: -22,
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(255,255,255,0.15)',
  },
  navButtonLeft: {
    left: 12,
  },
  navButtonRight: {
    right: 12,
  },
  navButtonDisabled: {
    opacity: 0.3,
  },
});
