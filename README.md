# data table 설계

- 데이터 정리 
1. 고객 데이터 
```mermaid
erDiagram
    USER {
        id VARCHAR PK "아이디"
        password VARCHAR "비밀번호(해시)"
        name VARCHAR "이름"
        gender ENUM "F, M"
        age INT "나이"
        role ENUM "Customer, Owner"
        phone_number VARCHAR "전화번호"
        email VARCHAR "이메일"

    }
```
```json
{
    "id":"to day so cold",
    "password":"12312331213",
    "name":"박찬혁",
    "gender": "F",
    "age": 21,
    "role": "Customer",
    "phone_number":"010-1234-5678",
    "email":"cubAnn@gmail.com"

}
```

2. 가게 데이터
```mermaid
erDiagram
    store {
        id INT PK "아이디"
        name VARCHAR "가게 이름"
        location VARCHAR "가게 위치"
        desciption TEXT "소개 글"
        owner_id VARCHAR(30) FK "사장 아이디"
    }
```

```json
{
    "id":"001",
    "name":"cubAnn",
    "location":"대전광역시 둔산동",
    "decription":"가게 설명",
    "owner_id":"사장 아이디"
}
```

3. 메뉴 데이터
```mermaid
erDiagram
    store{
        id INT PK "메뉴 아이디"
        name VARCHAR "가게 이름"
        price INT "가격" 
        request TEXT "메뉴 소개 글"
        store_id INT FK "가게 아이디"
    }
```
```json
{
    "id":"001",
    "name":"sisi",
    "request":"yami",
    "store_id":"010"
}
```

4. 찜 
```mermaid 
erDiagram
    favoite{
        user_id VARCHAR PK FK "유저 아이디"
        store_id INT PK FK "가게 아이디"
    }
```

5. 알러지
```mermaid
erDiagram
    allergy{
        id INT PK "알러지 아이디"
        name VARCHAR "알러지 재료 이름"
    }
```

7. 리뷰 데이터
- 리뷰 댓글
- 리뷰 점수
 
 
