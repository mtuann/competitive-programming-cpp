// Brute force for Counting Numbers: check every x in [a, b] (the generator keeps b - a small).
#include <iostream>
#include <string>

using namespace std;

int main() {
    long long a, b;
    cin >> a >> b;
    long long count = 0;
    for (long long x = a; x <= b; ++x) {
        string s = to_string(x);
        bool ok = true;
        for (size_t i = 1; i < s.size(); ++i)
            if (s[i] == s[i - 1]) ok = false;
        count += ok;
    }
    cout << count << '\n';
    return 0;
}
