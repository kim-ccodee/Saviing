package saviing.game.pet.domain.exception;

import saviing.game.character.domain.model.vo.CharacterId;
import saviing.game.pet.domain.model.vo.PetId;

/**
 * 펫 접근 권한이 없을 때 발생하는 예외
 * 다른 캐릭터의 펫에 접근하려고 할 때 발생합니다.
 */
public class PetForbiddenException extends PetException {

    public PetForbiddenException() {
        super(PetErrorCode.PET_FORBIDDEN);
    }

    public PetForbiddenException(String message) {
        super(PetErrorCode.PET_FORBIDDEN, message);
    }

    /**
     * 펫 ID와 캐릭터 ID로 PetForbiddenException을 생성합니다.
     *
     * @param petId 접근하려던 펫 ID
     * @param characterId 접근을 시도한 캐릭터 ID
     * @return PetForbiddenException 인스턴스
     */
    public static PetForbiddenException withPetIdAndCharacterId(PetId petId, CharacterId characterId) {
        return new PetForbiddenException(
            String.format("펫에 접근할 수 없습니다. 펫 ID: %d, 캐릭터 ID: %d",
                petId.value(), characterId.value())
        );
    }
}