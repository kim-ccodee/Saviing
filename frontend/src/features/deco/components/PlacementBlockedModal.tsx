import { Modal } from '@/features/game/shared/components/GameModal';

interface PlacementBlockedModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const PlacementBlockedModal = ({ isOpen, onClose }: PlacementBlockedModalProps) => {
  const buttons = [
    {
      text: '확인',
      onClick: onClose,
      className:
        'bg-primary text-white focus:ring-1 focus:ring-primary focus:outline-none active:scale-95 active:brightness-90',
    },
  ];

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="배치할 수 없어요"
      description="선택한 아이템을 배치할 공간이 없어요. 다른 아이템을 선택하거나 배치된 아이템을 정리해보세요."
      buttons={buttons}
    />
  );
};

