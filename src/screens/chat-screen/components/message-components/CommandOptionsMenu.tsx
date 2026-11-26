import { useTailwind } from '@/theme/useTailwind';
import { useSplitView } from '@/navigation/split/SplitViewContext';
import React, { useMemo } from 'react';
import { Alert, Linking, Platform, Pressable, Text } from 'react-native';
import {
  pick,
  types as documentPickerTypes,
  errorCodes as documentPickerErrorCodes,
  isErrorWithCode,
  type DocumentPickerResponse,
} from '@react-native-documents/picker';
import { Asset, launchCamera, launchImageLibrary } from 'react-native-image-picker';
import { PERMISSIONS, request, RESULTS } from 'react-native-permissions';
import Animated, { SlideInDown, SlideOutDown } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAppDispatch, useAppSelector } from '@/hooks';
import type { AppDispatch } from '@/store';
import { selectIsPrivateMessage, updateAttachments } from '@/store/conversation/sendMessageSlice';
import { lineStickersAvailable } from '@/utils/line/lineStickers';
import { useChatWindowContext, useRefsContext } from '@/context';
import {
  AttachFileIcon,
  CameraIcon,
  MacrosIcon,
  PackageIcon,
  PhotosIcon,
  QrCodeIcon,
  ShoppingBagIcon,
  StickerIcon,
  WhatsAppMonochromeIcon,
} from '@/svg-icons';
import { isAWhatsAppChannel, useHaptic, useScaleAnimation } from '@/utils';
import { Icon } from '@/components-next/common';
import { MAXIMUM_FILE_UPLOAD_SIZE } from '@/constants';
import i18n from '@/i18n';
import { showToast } from '@/utils/toastUtils';
import { checkUploadSize } from '@/utils/fileUploadLimits';
import { useUploadLimit } from '../reply-box/useUploadLimit';
import { selectConversationById } from '@/store/conversation/conversationSelectors';
import { selectInboxById } from '@/store/inbox/inboxSelectors';
import { usePromptPayAvailable } from '../payments/usePromptPayAvailable';
import { useCatalogAvailable } from '../catalog/useCatalogAvailable';

type MaxSizeFor = (mime?: string) => number;
const installationLimit: MaxSizeFor = () => MAXIMUM_FILE_UPLOAD_SIZE;

export const handleOpenPhotosLibrary = async (
  dispatch: AppDispatch,
  maxSizeFor: MaxSizeFor = installationLimit,
) => {
  const pickedAssets = await launchImageLibrary({
    quality: 1,
    selectionLimit: 4,
    mediaType: 'mixed',
    presentationStyle: 'formSheet',
  });
  if (pickedAssets.didCancel) {
  } else if (pickedAssets.errorCode) {
    Alert.alert(
      'Permission Denied',
      pickedAssets.errorMessage ||
        'The permission to access the photo library has been denied and cannot be requested again. Please enable it in your device settings if you wish to access photos from your library.',
      [
        {
          text: 'Cancel',
          style: 'cancel',
        },
        {
          text: 'Open Settings',
          onPress: () => {
            // Open app settings
            Linking.openSettings();
          },
        },
      ],
      { cancelable: false },
    );
  } else {
    if (pickedAssets.assets && pickedAssets.assets?.length > 0) {
      validateFileAndSetAttachments(dispatch, pickedAssets.assets[0], maxSizeFor);
    }
  }
};

export const handleLaunchCamera = async (
  dispatch: AppDispatch,
  maxSizeFor: MaxSizeFor = installationLimit,
) => {
  request(Platform.OS === 'ios' ? PERMISSIONS.IOS.CAMERA : PERMISSIONS.ANDROID.CAMERA).then(
    async result => {
      if (RESULTS.BLOCKED === result) {
        Alert.alert(
          'Permission Denied',
          'The permission to access the camera has been denied and cannot be requested again. Please enable it in your device settings if you wish to use the camera feature.',
          [
            {
              text: 'Cancel',
              style: 'cancel',
            },
            {
              text: 'Open Settings',
              onPress: () => {
                // Open app settings
                Linking.openSettings();
              },
            },
          ],
          { cancelable: false },
        );
      }
      if (RESULTS.GRANTED === result) {
        const imageResult = await launchCamera({
          presentationStyle: 'formSheet',
          mediaType: 'mixed',
        });
        if (imageResult.didCancel) {
        } else if (imageResult.errorCode) {
        } else {
          if (imageResult.assets && imageResult.assets?.length > 0) {
            validateFileAndSetAttachments(dispatch, imageResult.assets[0], maxSizeFor);
          }
        }
      }
    },
  );
};

/**
 * Doing this so that the our Store Object Attachments is of single type - Asset from Image Picker Library
 * The function `mapObject` takes an object of type `DocumentPickerResponse` and returns an array of
 * `Asset` objects with properties `fileName`, `fileSize`, `type`, and `uri`.
 * @param {DocumentPickerResponse} originalObject - The originalObject parameter is of type
 * DocumentPickerResponse.
 * @returns The function `mapObject` is returning an array of `Asset` objects.
 */
const mapObject = (originalObject: DocumentPickerResponse): Asset[] => {
  return [
    {
      fileName: originalObject.name || '',
      fileSize: originalObject.size || 0,
      type: originalObject.type || '',
      uri: originalObject.uri || '',
    },
  ];
};

export const handleAttachFile = async (
  dispatch: AppDispatch,
  maxSizeFor: MaxSizeFor = installationLimit,
) => {
  try {
    const result = await pick({
      type: [
        documentPickerTypes.allFiles,
        documentPickerTypes.images,
        documentPickerTypes.plainText,
        documentPickerTypes.audio,
        documentPickerTypes.pdf,
        documentPickerTypes.zip,
        documentPickerTypes.csv,
        documentPickerTypes.doc,
        documentPickerTypes.docx,
        documentPickerTypes.ppt,
        documentPickerTypes.pptx,
        documentPickerTypes.xls,
        documentPickerTypes.xlsx,
      ],
      presentationStyle: 'formSheet',
    });
    // TODO: Support multiple files
    const file = mapObject(result[0])[0];
    validateFileAndSetAttachments(dispatch, file, maxSizeFor);
  } catch (err) {
    if (isErrorWithCode(err) && err.code === documentPickerErrorCodes.OPERATION_CANCELED) {
      // User cancelled the picker
    } else {
      throw err;
    }
  }
};

const ADD_MENU_OPTIONS = [
  {
    id: 'photos',
    icon: <PhotosIcon />,
    titleKey: 'CONVERSATION_ATTACHMENT.OPTIONS.PHOTOS',
    handlePress: handleOpenPhotosLibrary,
  },
  {
    id: 'camera',
    icon: <CameraIcon />,
    titleKey: 'CONVERSATION_ATTACHMENT.OPTIONS.CAMERA',
    handlePress: handleLaunchCamera,
  },
  {
    id: 'attach_file',
    icon: <AttachFileIcon />,
    titleKey: 'CONVERSATION_ATTACHMENT.OPTIONS.ATTACH_FILE',
    handlePress: handleAttachFile,
  },
  {
    id: 'macros',
    icon: <MacrosIcon />,
    titleKey: 'CONVERSATION_ATTACHMENT.OPTIONS.MACROS',
    handlePress: () => {},
  },
];

// SmartBiz: PromptPay payment request (shown when the account has the feature on).
const PAYMENT_MENU_OPTION = {
  id: 'payment_request',
  icon: <QrCodeIcon />,
  titleKey: 'PAYMENTS.MENU',
  handlePress: () => {},
};

const CATALOG_MENU_OPTION = {
  id: 'product_picker',
  icon: <ShoppingBagIcon />,
  titleKey: 'CATALOG.MENU',
  handlePress: () => {},
};

const ORDERS_MENU_OPTION = {
  id: 'orders',
  icon: <PackageIcon />,
  titleKey: 'ORDERS.MENU',
  handlePress: () => {},
};

// SmartBiz: LINE stickers (mobile-chat-parity.md §3.4.2).
const LINE_STICKERS_MENU_OPTION = {
  id: 'line_stickers',
  icon: <StickerIcon />,
  titleKey: 'CONVERSATION.LINE.STICKERS',
  handlePress: () => {},
};

const TEMPLATES_MENU_OPTION = {
  id: 'whatsapp_templates',
  icon: <WhatsAppMonochromeIcon />,
  titleKey: 'CONVERSATION_ATTACHMENT.OPTIONS.WHATSAPP_TEMPLATES',
  handlePress: () => {},
};

// SmartBiz: up to 95 MB, channel caps as on the web; the message names the limit that applied.
export const validateFileAndSetAttachments = async (
  dispatch: AppDispatch,
  attachment: Asset,
  maxSizeFor: MaxSizeFor = installationLimit,
) => {
  const limit = checkUploadSize(attachment, maxSizeFor);
  if (limit === null) {
    dispatch(updateAttachments([attachment]));
  } else {
    showToast({ message: i18n.t('CONVERSATION.FILE_SIZE_LIMIT', { size: limit }) });
  }
};

type MenuOptionProps = {
  index: number;
  menuOption: (typeof ADD_MENU_OPTIONS)[0];
};

const MenuOption = (props: MenuOptionProps) => {
  const tailwind = useTailwind();
  const { index, menuOption } = props;
  const dispatch = useAppDispatch();
  const {
    macrosListSheetRef,
    whatsAppTemplatesSheetRef,
    paymentRequestSheetRef,
    productPickerSheetRef,
    ordersSheetRef,
    lineStickerSheetRef,
  } = useRefsContext();
  const splitView = useSplitView();

  const { animatedStyle, handlers } = useScaleAnimation();
  const hapticSelection = useHaptic();
  const maxSizeFor = useUploadLimit();

  const handlePress = () => {
    hapticSelection?.();
    menuOption?.handlePress(dispatch, maxSizeFor);
    if (menuOption.id === 'macros') {
      if (splitView) splitView.openMacros();
      else macrosListSheetRef.current?.present();
    }
    if (menuOption.id === 'whatsapp_templates') {
      whatsAppTemplatesSheetRef.current?.present();
    }
    if (menuOption.id === 'payment_request') {
      paymentRequestSheetRef.current?.present();
    }
    if (menuOption.id === 'product_picker') {
      productPickerSheetRef.current?.present();
    }
    if (menuOption.id === 'orders') {
      ordersSheetRef.current?.present();
    }
    if (menuOption.id === 'line_stickers') {
      lineStickerSheetRef.current?.present();
    }
  };

  return (
    <Animated.View style={[tailwind.style('mb-3'), animatedStyle]}>
      <Pressable onPress={handlePress} {...handlers}>
        <Animated.View key={index} style={[tailwind.style('flex-row items-center justify-start')]}>
          <Animated.View style={tailwind.style('p-2')}>
            <Icon icon={menuOption.icon} size={24} />
          </Animated.View>
          <Text
            style={tailwind.style(
              'text-base font-inter-normal-20 leading-[18px] tracking-[0.24px] text-gray-950 pl-5',
            )}>
            {i18n.t(menuOption.titleKey)}
          </Text>
        </Animated.View>
      </Pressable>
    </Animated.View>
  );
};

export const CommandOptionsMenu = () => {
  const tailwind = useTailwind();
  const { bottom } = useSafeAreaInsets();
  const isAndroid = Platform.OS === 'android';
  const { conversationId } = useChatWindowContext();
  const conversation = useAppSelector(state => selectConversationById(state, conversationId));
  const inboxId = conversation?.inboxId;
  const inbox = useAppSelector(state => (inboxId ? selectInboxById(state, inboxId) : undefined));

  const isPaymentAvailable = usePromptPayAvailable(conversationId);
  const isCatalogAvailable = useCatalogAvailable();
  const isPrivate = useAppSelector(selectIsPrivateMessage);

  const menuOptions = useMemo(() => {
    const options = [...ADD_MENU_OPTIONS];
    if (inbox && isAWhatsAppChannel(inbox)) options.push(TEMPLATES_MENU_OPTION);
    if (lineStickersAvailable(inbox, isPrivate)) options.push(LINE_STICKERS_MENU_OPTION);
    if (isCatalogAvailable) options.push(CATALOG_MENU_OPTION, ORDERS_MENU_OPTION);
    if (isPaymentAvailable) options.push(PAYMENT_MENU_OPTION);
    return options;
  }, [inbox, isPaymentAvailable, isCatalogAvailable, isPrivate]);

  const perItemHeight = isAndroid ? 53 : 44;
  const containerHeight = perItemHeight * menuOptions.length + (bottom === 0 ? 16 : bottom);

  return (
    <Animated.View
      entering={SlideInDown.springify().mass(1).damping(29).stiffness(140)}
      exiting={SlideOutDown.springify().mass(1).damping(29).stiffness(140)}
      style={tailwind.style('mx-1 pt-2 items-start', `h-[${containerHeight}px]`)}>
      {menuOptions.map((menuOption, index) => {
        return <MenuOption key={menuOption.id} {...{ menuOption, index }} />;
      })}
    </Animated.View>
  );
};
