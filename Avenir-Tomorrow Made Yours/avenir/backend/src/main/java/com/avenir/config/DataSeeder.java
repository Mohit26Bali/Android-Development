package com.avenir.config;

import com.avenir.entity.Account;
import com.avenir.service.CardService;
import com.avenir.entity.Customer;
import com.avenir.repository.AccountRepository;
import com.avenir.repository.CustomerRepository;
import org.springframework.boot.CommandLineRunner;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;

/**
 * Loads the sample data from the assignment when the app starts.
 * All names and passwords are fictional test data.
 */
@Component
public class DataSeeder implements CommandLineRunner {

    private final CustomerRepository customers;
    private final AccountRepository accounts;
    private final PasswordEncoder passwordEncoder;
    private final CardService cardService;

    // Spring passes these in (constructor injection)
    public DataSeeder(CustomerRepository customers, AccountRepository accounts,
                      PasswordEncoder passwordEncoder, CardService cardService) {
        this.cardService = cardService;
        this.customers = customers;
        this.accounts = accounts;
        this.passwordEncoder = passwordEncoder;
    }

    // Runs once after startup. @Transactional: all of it is saved, or none
    @Override
    @Transactional
    public void run(String... args) {
        if (customers.count() == 0) {
            loadSampleData(); // only on an empty database
        }

        // Customers who can log in but have no bank account yet. Added one
        // by one, so an existing database gets them without being reset
        createIfMissing("Emma Moreau", "emma@avenir.com");
        createIfMissing("Lucas Bernard", "lucas@avenir.com");
        createIfMissing("Manon Petit", "manon@avenir.com");

        // Accounts made before cards existed get theirs now
        accounts.findAll().forEach(cardService::issueIfMissing);
    }

    private void createIfMissing(String name, String email) {
        if (customers.findByEmail(email).isEmpty()) {
            createCustomer(name, email);
        }
    }

    // The customers and accounts listed in the assignment
    private void loadSampleData() {
        Customer louis = createCustomer("Louis Martin", "louis@avenir.com");
        Customer chloe = createCustomer("Chloe Dubois", "chloe@avenir.com");
        Customer hugo = createCustomer("Hugo Laurent", "hugo@avenir.com");

        customers.save(new Customer("Bank Admin", "admin@avenir.com",
                passwordEncoder.encode("Admin@123"), Customer.Role.ADMIN));

        openAccount("1000001001", Account.Type.SAVINGS, "50000.00", louis);
        openAccount("1000001002", Account.Type.SAVINGS, "25000.00", louis);
        openAccount("1000001003", Account.Type.SAVINGS, "75000.00", chloe);
        openAccount("1000001004", Account.Type.CURRENT, "100000.00", hugo);
    }

    // Saves a customer; every test customer has the password Password@123
    private Customer createCustomer(String name, String email) {
        return customers.save(new Customer(name, email,
                passwordEncoder.encode("Password@123"), Customer.Role.CUSTOMER));
    }

    // Saves one account. The balance is text so BigDecimal stays exact
    private void openAccount(String number, Account.Type type,
                             String balance, Customer owner) {
        accounts.save(new Account(number, type, new BigDecimal(balance), owner));
    }
}
