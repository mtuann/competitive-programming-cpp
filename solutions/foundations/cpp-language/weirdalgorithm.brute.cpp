// Brute force for CSES 1068 Weird Algorithm: build the whole sequence with 128-bit values,
// then print it. __int128 cannot overflow here (the largest value for n <= 10^6 is about 5.7 * 10^10).
#include <iostream>
#include <string>
#include <vector>

using namespace std;

string to_text(__int128 x) {
    string s;
    do {
        s.insert(s.begin(), char('0' + int(x % 10)));
        x /= 10;
    } while (x > 0);
    return s;
}

int main() {
    long long start;
    cin >> start;
    vector<__int128> seq = {start};
    while (seq.back() != 1) {
        __int128 x = seq.back();
        seq.push_back(x % 2 == 0 ? x / 2 : 3 * x + 1);
    }
    for (size_t i = 0; i < seq.size(); ++i) {
        if (i > 0) cout << ' ';
        cout << to_text(seq[i]);
    }
    cout << '\n';
    return 0;
}
