package com.avenir.dto;

import com.avenir.entity.Beneficiary;

public record BeneficiaryResponse(
        Long beneficiaryId,
        String nickname,
        String accountNumber,
        String holderName
) {
    public static BeneficiaryResponse from(Beneficiary b) {
        return new BeneficiaryResponse(b.getBeneficiaryId(), b.getNickname(),
                b.getAccountNumber(), b.getHolderName());
    }
}
