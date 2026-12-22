pipeline {
    agent any

    environment {
        BACKEND_IMAGE  = 'resumecraft-backend'
        FRONTEND_IMAGE = 'resumecraft-frontend'
    }

    stages {
        stage('Checkout') {
            steps {
                checkout scm
            }
        }

        stage('Backend Install & Check') {
            steps {
                dir('backend') {
                    sh 'npm ci'
                    sh 'node --check server.js'
                }
            }
        }

        stage('Frontend Install & Build') {
            steps {
                dir('client') {
                    sh 'npm ci'
                    sh 'npm run build'
                }
            }
        }

        stage('Docker Build') {
            steps {
                sh "docker build -t ${BACKEND_IMAGE}:latest ./backend"
                sh "docker build -t ${FRONTEND_IMAGE}:latest ./client"
            }
        }
    }

    post {
        success {
            echo 'Pipeline passed: Backend checked, Frontend built, Docker images created.'
        }
        failure {
            echo 'Pipeline failed. Check the stage logs above.'
        }
    }
}