import pako from 'pako';
import b64 from 'btoa-lite';

export const encodeDSL = (dsl) => {
    if (!dsl) return '';
    const data = new TextEncoder().encode(dsl);
    const compressed = pako.deflate(data, { level: 9 });
    const result = b64(String.fromCharCode.apply(null, compressed))
        .replace(/\+/g, '-')
        .replace(/\//g, '_');
    return result;
};

export const getKrokiUrl = (dsl) => {
    const encoded = encodeDSL(dsl);
    if (!encoded) return '';
    return `https://kroki.io/structurizr/svg/${encoded}`;
};

export const DEFAULT_DSL = `workspace "Internet Banking" "An example of a complex C4 model." {
    model {
        user = person "Personal Banking Customer" "A customer of the bank, with personal bank accounts."
        supportStaff = person "Customer Service Staff" "Customer service staff within the bank."
        backOffice = person "Back Office Staff" "Administration and support staff within the bank."
        
        group "Big Bank plc" {
            mainframe = softwareSystem "Mainframe Banking System" "Stores all of the core banking information about customers, accounts, transactions, etc." "Existing System"
            emailSystem = softwareSystem "E-mail System" "The internal Microsoft Exchange e-mail system." "Existing System"

            bankingSystem = softwareSystem "Internet Banking System" "Allows customers to view information about their bank accounts, and make payments." {
                webApp = container "Web Application" "Delivers the static content and the Internet banking single page application." "JavaScript and React"
                spa = container "Single-Page Application" "Provides all of the Internet banking functionality to customers via their web browser." "JavaScript and React"
                mobileApp = container "Mobile App" "Provides a limited subset of the Internet banking functionality to customers via their mobile device." "Xamarin"
                database = container "Database" "Stores user registration information, hashed authentication credentials, access logs, etc." "Oracle Database Schema" "Database"
                
                apiApp = container "API Application" "Provides Internet banking functionality via a JSON/HTTPS API." "Java and Spring Boot" {
                    signinController = component "Sign In Controller" "Allows users to sign in to the Internet Banking System." "Spring MVC Rest Controller"
                    accountsSummaryController = component "Accounts Summary Controller" "Provides customers with an overview of their bank accounts." "Spring MVC Rest Controller"
                    resetPasswordController = component "Reset Password Controller" "Allows users to reset their passwords with a single use token." "Spring MVC Rest Controller"
                    securityComponent = component "Security Component" "Provides functionality related to signing in, changing passwords, etc." "Spring Bean"
                    mainframeBankingSystemFacade = component "Mainframe Banking System Facade" "Used to access the mainframe banking system." "Spring Bean"
                }
            }
        }

        # relationships
        user -> webApp "Visits bigbank.com/ib using" "HTTPS"
        user -> spa "Views account balances, and makes payments using"
        user -> mobileApp "Views account balances, and makes payments using"
        webApp -> spa "Delivers to the customer's web browser"
        spa -> apiApp "Makes API calls to" "JSON/HTTPS"
        mobileApp -> apiApp "Makes API calls to" "JSON/HTTPS"
        apiApp -> database "Reads from and writes to" "JDBC"
        spa -> signinController "Submits credentials to"
        
        signinController -> securityComponent "Uses"
        accountsSummaryController -> mainframeBankingSystemFacade "Uses"
        resetPasswordController -> securityComponent "Uses"
        resetPasswordController -> emailSystem "Sends e-mail using"
        securityComponent -> database "Reads from and writes to" "JDBC"
        mainframeBankingSystemFacade -> mainframe "Uses" "XML/HTTPS"

        # bankingSystem -> emailSystem "Sends e-mail using"
        emailSystem -> user "Sends e-mails to"
        # bankingSystem -> mainframe "Gets account information from, and makes payments using"
        
        supportStaff -> bankingSystem "Uses"
        backOffice -> mainframe "Uses"
    }

    views {
        systemContext bankingSystem "SystemContext" {
            include *
            autolayout lr
        }

        container bankingSystem "Containers" {
            include *
            autolayout lr
        }

        component apiApp "Components" {
            include *
            autolayout lr
        }

        dynamic apiApp "SignIn" "Summarises the 'sign in' process." {
            spa -> signinController "Submits credentials to"
            signinController -> securityComponent "Validates credentials using"
            securityComponent -> database "Queries user information from"
            autolayout lr
        }

        styles {
            element "Element" {
                color #ffffff
            }
            element "Software System" {
                background #1168bd
            }
            element "Container" {
                background #438dd5
            }
            element "Component" {
                background #85bbf0
                color #000000
            }
            element "Person" {
                background #08427b
                shape Person
            }
            element "Database" {
                shape Cylinder
            }
        }
    }
}`;
