pipeline {
    agent any

    stages {
        stage('Hello') {
            steps {
                echo '깃랩 파일로 빌드'
            }
        }
        stage('Checkout') {
            steps {
                checkout scm
                echo '코드 다운로드 완료'
            }
        }
    }
}