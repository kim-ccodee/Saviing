package saviing.game.pet.application.service;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import saviing.game.inventory.domain.model.aggregate.PetInventory;
import saviing.game.inventory.domain.model.vo.InventoryItemId;
import saviing.game.inventory.domain.repository.InventoryRepository;
import saviing.game.pet.application.dto.query.GetPetInfoQuery;
import saviing.game.pet.application.dto.result.PetResult;
import saviing.game.pet.application.mapper.PetResultMapper;
import saviing.game.pet.domain.exception.PetForbiddenException;
import saviing.game.pet.domain.exception.PetNotFoundException;
import saviing.game.pet.domain.model.aggregate.Pet;
import saviing.game.pet.domain.repository.PetRepository;

/**
 * 펫 조회 서비스
 * 펫의 조회 작업을 처리합니다.
 */
@Slf4j
@Service
@Transactional(readOnly = true)
@RequiredArgsConstructor
public class PetQueryService {

    private final PetRepository petRepository;
    private final InventoryRepository inventoryRepository;
    private final PetResultMapper petResultMapper;

    /**
     * 펫 정보를 조회합니다.
     * 소유권을 확인한 후 펫 상세 정보를 반환합니다.
     *
     * @param query 펫 조회 쿼리 (petId, characterId)
     * @return 조회된 펫 결과
     */
    public PetResult getPetInfo(GetPetInfoQuery query) {
        log.debug("펫 정보 조회 시작: petId={}, characterId={}",
            query.petId().value(), query.characterId().value());

        // 1. 소유권 확인: PetInventory 조회
        InventoryItemId inventoryItemId = InventoryItemId.of(query.petId().value());
        PetInventory petInventory = inventoryRepository
            .findPetByInventoryItemIdAndCharacterId(inventoryItemId, query.characterId())
            .orElseThrow(() -> PetForbiddenException.withPetIdAndCharacterId(
                query.petId(), query.characterId()));

        // 2. Pet 정보 조회
        Pet pet = petRepository.findById(inventoryItemId)
            .orElseThrow(() -> new PetNotFoundException(inventoryItemId));  // petId = inventoryItemId

        // 3. 결과 매핑
        PetResult result = petResultMapper.toResult(pet);

        log.debug("펫 정보 조회 완료: petId={}", query.petId().value());
        return result;
    }
}