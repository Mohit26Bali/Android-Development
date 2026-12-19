package com.avenir.service;

import com.avenir.dto.BeneficiaryRequest;
import com.avenir.dto.BeneficiaryResponse;
import com.avenir.entity.Account;
import com.avenir.entity.Beneficiary;
import com.avenir.entity.Customer;
import com.avenir.repository.AccountRepository;
import com.avenir.repository.BeneficiaryRepository;
import com.avenir.repository.CustomerRepository;
import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

/** Saved payees. Every method uses the email from the token, never from the request. */
@Service
@Transactional(readOnly = true)
public class BeneficiaryService {

    private final BeneficiaryRepository beneficiaries;
    private final AccountRepository accounts;
    private final CustomerRepository customers;

    public BeneficiaryService(BeneficiaryRepository beneficiaries,
                              AccountRepository accounts, CustomerRepository customers) {
        this.beneficiaries = beneficiaries;
        this.accounts = accounts;
        this.customers = customers;
    }

    public List<BeneficiaryResponse> list(String email) {
        return beneficiaries.findByCustomerEmailOrderByNicknameAsc(email).stream()
                .map(BeneficiaryResponse::from).toList();
    }

    @Transactional
    public BeneficiaryResponse add(String email, BeneficiaryRequest request) {
        String number = request.accountNumber().trim();

        Account target = accounts.findByAccountNumber(number).orElseThrow(() ->
                new ResponseStatusException(HttpStatus.NOT_FOUND, "No account with that number"));
        if (target.getCustomer().getEmail().equals(email)) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                    "That is your own account. Use Transfer between your accounts instead");
        }
        if (beneficiaries.existsByCustomerEmailAndAccountNumber(email, number)) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "This payee is already saved");
        }

        Customer owner = customers.findByEmail(email).orElseThrow(() ->
                new ResponseStatusException(HttpStatus.NOT_FOUND, "Customer not found"));
        String nickname = request.nickname() == null || request.nickname().isBlank()
                ? target.getAccountHolderName() : request.nickname().trim();

        return BeneficiaryResponse.from(beneficiaries.save(
                new Beneficiary(owner, nickname, number, target.getAccountHolderName())));
    }

    // Someone else's payee gets the same 404 as a missing one
    @Transactional
    public void delete(String email, Long id) {
        Beneficiary b = beneficiaries.findByBeneficiaryIdAndCustomerEmail(id, email)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Payee not found"));
        beneficiaries.delete(b);
    }
}
