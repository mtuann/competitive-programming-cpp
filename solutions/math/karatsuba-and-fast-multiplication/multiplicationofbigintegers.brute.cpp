// Brute force for Multiplication of Big Integers: schoolbook on decimal digits (one digit per cell,
// carry after every row), no limbs and no Karatsuba, so it shares no code with the solution.
#include <iostream>
#include <string>
#include <vector>

using namespace std;

int main() {
    int T;
    if (!(cin >> T)) return 0;
    while (T--) {
        string A, B;
        cin >> A >> B;
        bool neg = false;
        if (A[0] == '-') { neg = !neg; A = A.substr(1); }
        if (B[0] == '-') { neg = !neg; B = B.substr(1); }
        vector<int> c(A.size() + B.size(), 0);  // c[k] = digit of 10^k
        for (int i = (int)A.size() - 1; i >= 0; --i) {
            int carry = 0;
            for (int j = (int)B.size() - 1; j >= 0; --j) {
                int k = (int)(A.size() - 1 - i) + (int)(B.size() - 1 - j);
                int v = c[k] + (A[i] - '0') * (B[j] - '0') + carry;
                c[k] = v % 10;
                carry = v / 10;
            }
            int k = (int)(A.size() - i) + (int)B.size() - 1;
            while (carry) {
                int v = c[k] + carry;
                c[k++] = v % 10;
                carry = v / 10;
            }
        }
        while (c.size() > 1 && c.back() == 0) c.pop_back();
        string s;
        for (int k = (int)c.size() - 1; k >= 0; --k) s += char('0' + c[k]);
        if (s == "0") neg = false;
        cout << (neg ? "-" : "") << s << '\n';
    }
    return 0;
}
