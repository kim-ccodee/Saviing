package saviing.game.pet.application.dto.query;

import saviing.game.character.domain.model.vo.CharacterId;
import saviing.game.pet.domain.model.vo.PetId;

/**
 * 펫 정보 조회 Query DTO
 * petId와 characterId를 통해 소유권을 확인하고 펫 정보를 조회합니다.
 */
public record GetPetInfoQuery(
    PetId petId,
    CharacterId characterId
) {
    /**
     * GetPetInfoQuery를 생성합니다.
     *
     * @param petId 펫 ID
     * @param characterId 캐릭터 ID
     * @return GetPetInfoQuery
     */
    public static GetPetInfoQuery of(Long petId, Long characterId) {
        return new GetPetInfoQuery(PetId.of(petId), CharacterId.of(characterId));
    }
}