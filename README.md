# data table 설계

- 데이터 정리 
1. 고객 데이터 
- 아이디 -> id INT PRIMARY KEY 
- 비밀 번호 -> VARCHAR(255)
- 회원번호 -> id_number VARCHAR(40) UNIQUE
- 이름 - name VARCAHR(30) 
- 성별 - gender ENUM ('F', 'M')
- 나이 - old INT
- 사장 고객 분류 customer ENUM ('C', 'B')



3. 가게 데이터
- 메뉴
- 사진 

4. 세트 메뉴 데이터
- 세트 메뉴

5. 자리 데이터
- 테이블 정보 
- 인원 수 
- 예약 시간 

7. 리뷰 데이터
- 리뷰 댓글
- 리뷰 점수
 
8. 찜 데이터
- 찜 현황

 
