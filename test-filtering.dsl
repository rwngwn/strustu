workspace {
    model {
        user = person "User" "A user of the system"
        
        enterprise "Big Corp" {
            iam = softwareSystem "Identity Provider" "Security system"
            
            systemA = softwareSystem "System A" "Core system" {
                web = container "Web App" "Frontend" "React"
                api = container "API" "Backend" "Node.js" {
                    auth = component "Auth Service" "Handles login" "Express"
                    data = component "Data Service" "Handles data" "Express"
                }
                db = container "Database" "Storage" "PostgreSQL"
            }
            
            systemB = softwareSystem "System B" "External system" {
                serviceB = container "Service B" "Process agent"
            }
        }

        # Relationships
        user -> web "Uses"
        web -> auth "Authenticates via"
        auth -> iam "Validates token"
        api -> db "Reads/Writes"
        api -> serviceB "Calls"
        serviceB -> db "Syncs data"
    }

    views {
        systemContext systemA "Context" {
            include *
            description "Should show user, systemA, iam, and systemB"
        }

        container systemA "Containers" {
            include *
            description "Should show user, systemA's containers, iam, and systemB"
        }

        component api "Components" {
            include *
            description "Should show api's components, web, db, iam, and systemB"
        }

        dynamic systemA "DynamicFlow" {
            user -> web "1. Logs in"
            web -> auth "2. Requests auth"
            auth -> iam "3. Verify"
            description "Step numbers should be visible"
        }
    }
}
