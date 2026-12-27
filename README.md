# data table 설계

- 데이터 정리 
1. 고객 데이터 
- 아이디 -> id VARCHAR(30) PRIMARY KEY 
- 비밀 번호 -> password VARCHAR(255) (암호화 필요)
- 이름 -> name VARCHAR(20)
- 성별 - gender ENUM ('F', 'M')
- 나이 - age INT(11)
- 사장 고객 분류 USE ENUM ('C', 'B')

```mermaid
erDiagram
    USER {
        id varchar PK "아이디"
        password varchar "비밀번호(해시)"
        name varchar "이름"
        gender enum "F, M"
        age int "나이"
        role enum "Customer, Owner"
    }
```
```json
{
    "id":"to day so cold",
    "password":"12312331213",
    "name":"박찬혁",
    "gender": "F",
    "age": 21,
    "role": "Customer"
}
```

2. 즐겨찾기 기능

3. 가게 데이터
- 가게 고유 id
- 가게 이름
- 위치 정보
- 사진 
- 소개 글

```mermaid
erDiagram
    store {
        id int PK "아이디"
        name varchar "가게 이름"
        location varchar "가게 위치"
        desciption text "소개 글"
    }
```

4. 메뉴 데이터
- 메뉴 명 
- 메뉴 가격 
- 메뉴 사진 

5. 자리 데이터
- 테이블 정보 
- 인원 수 
- 예약 시간 

7. 리뷰 데이터
- 리뷰 댓글
- 리뷰 점수
 
8. 찜 데이터
- 찜 현황

 
